const loadImage = file => new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => { URL.revokeObjectURL(objectUrl); resolve(image); };
    image.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error('Não foi possível ler a imagem enviada.')); };
    image.src = objectUrl;
});

const renderPng = (image, size) => new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    if (!context) return reject(new Error('Este navegador não conseguiu preparar o favicon.'));

    const scale = Math.min(size / image.width, size / image.height);
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));
    context.clearRect(0, 0, size, size);
    context.drawImage(image, Math.round((size - width) / 2), Math.round((size - height) / 2), width, height);
    canvas.toBlob(async blob => {
        if (!blob) return reject(new Error('Não foi possível converter a imagem para favicon.'));
        resolve(new Uint8Array(await blob.arrayBuffer()));
    }, 'image/png');
});

// ICO que contém quadros PNG, suportado pelos navegadores atuais.
export const convertImageToFavicon = async sourceFile => {
    if (!sourceFile || !String(sourceFile.type || '').startsWith('image/')) {
        throw new Error('Selecione um arquivo de imagem para o favicon.');
    }

    const image = await loadImage(sourceFile);
    const sizes = [16, 32, 48, 64];
    const frames = await Promise.all(sizes.map(size => renderPng(image, size)));
    const headerSize = 6 + sizes.length * 16;
    const totalSize = headerSize + frames.reduce((total, frame) => total + frame.length, 0);
    const ico = new ArrayBuffer(totalSize);
    const view = new DataView(ico);
    view.setUint16(0, 0, true);
    view.setUint16(2, 1, true);
    view.setUint16(4, sizes.length, true);

    let imageOffset = headerSize;
    frames.forEach((frame, index) => {
        const entryOffset = 6 + index * 16;
        const size = sizes[index];
        view.setUint8(entryOffset, size === 256 ? 0 : size);
        view.setUint8(entryOffset + 1, size === 256 ? 0 : size);
        view.setUint8(entryOffset + 2, 0);
        view.setUint8(entryOffset + 3, 0);
        view.setUint16(entryOffset + 4, 1, true);
        view.setUint16(entryOffset + 6, 32, true);
        view.setUint32(entryOffset + 8, frame.length, true);
        view.setUint32(entryOffset + 12, imageOffset, true);
        new Uint8Array(ico, imageOffset, frame.length).set(frame);
        imageOffset += frame.length;
    });

    return new File([ico], 'favicon.ico', { type: 'image/x-icon' });
};
