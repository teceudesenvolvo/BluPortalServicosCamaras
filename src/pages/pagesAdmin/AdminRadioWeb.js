import React, { useEffect, useState } from 'react';
import AdminSidebar from '../../components/AdminSidebar';
import { doc, firestore, onSnapshot, setDoc, serverTimestamp } from '../../services/firebaseApi';
import { LiaBookSolid, LiaMicrophoneSolid, LiaPlusSolid, LiaSaveSolid, LiaSignalSolid, LiaTrashSolid } from 'react-icons/lia';
import '../pagesUser/RadioWeb.css';

const DAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const EMPTY_PROGRAM = { title: '', presenter: '', start: '08:00', end: '09:00', days: [1, 2, 3, 4, 5] };
const safeHttpsUrl = value => {
    try { const url = new URL(value); return url.protocol === 'https:' ? url.href : ''; } catch { return ''; }
};

export default function AdminRadioWeb() {
    const [config, setConfig] = useState({ stationName: '', azuracastBaseUrl: '', stationId: '', streamUrl: '', schedule: [] });
    const [program, setProgram] = useState(EMPTY_PROGRAM);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState('');
    const [error, setError] = useState('');
    const [activeTab, setActiveTab] = useState('station');
    const [obsHelpOpen, setObsHelpOpen] = useState(false);

    useEffect(() => onSnapshot(doc(firestore, 'radio-config', 'portal'), snapshot => {
        if (snapshot.exists()) setConfig(current => ({ ...current, ...snapshot.data() }));
        setLoading(false);
    }, loadError => {
        console.error('Erro ao carregar configurações da Rádio Web:', loadError);
        setError('Não foi possível carregar as configurações da rádio.');
        setLoading(false);
    }), []);

    const saveConfig = async event => {
        event?.preventDefault?.();
        setSaving(true); setError(''); setNotice('');
        try {
            await setDoc(doc(firestore, 'radio-config', 'portal'), {
                stationName: config.stationName.trim(),
                azuracastBaseUrl: safeHttpsUrl(config.azuracastBaseUrl),
                stationId: config.stationId.trim(),
                streamUrl: safeHttpsUrl(config.streamUrl),
                schedule: config.schedule || [],
                updatedAt: serverTimestamp(),
            }, { merge: true });
            setNotice('Configurações da estação salvas.');
        } catch (saveError) {
            console.error('Erro ao salvar configurações da Rádio Web:', saveError);
            setError('Não foi possível salvar. Confira se a Rádio Web está habilitada e tente novamente.');
        } finally { setSaving(false); }
    };

    const toggleDay = day => setProgram(current => ({ ...current, days: current.days.includes(day) ? current.days.filter(item => item !== day) : [...current.days, day].sort() }));
    const addProgram = event => {
        event.preventDefault();
        if (!program.title.trim() || !program.days.length) {
            setError('Informe o nome do programa e selecione pelo menos um dia.');
            return;
        }
        if (program.start === program.end) {
            setError('O horário de início e fim não pode ser igual.');
            return;
        }
        setConfig(current => ({ ...current, schedule: [...(current.schedule || []), { ...program, id: `program-${Date.now()}` }].sort((a, b) => a.start.localeCompare(b.start)) }));
        setProgram(EMPTY_PROGRAM);
        setError(''); setNotice('Programa adicionado à grade. Salve as configurações para publicar a programação.');
    };

    const removeProgram = id => setConfig(current => ({ ...current, schedule: current.schedule.filter(item => item.id !== id) }));

    return <div className="dashboard-layout"><AdminSidebar /><main className="dashboard-content radio-web-page radio-admin-page">
        <header className="page-header-container radio-web-header"><div><span className="radio-eyebrow"><LiaMicrophoneSolid /> ESTAÇÃO E PROGRAMAÇÃO</span><h1>Rádio Web</h1><p>Configure o player público e organize a grade semanal da Câmara.</p></div></header>
        <nav className="radio-tabs" aria-label="Seções da Rádio Web" role="tablist">
            <button type="button" role="tab" aria-selected={activeTab === 'station'} onClick={() => setActiveTab('station')}><LiaMicrophoneSolid /> Estação e transmissão</button>
            <button type="button" role="tab" aria-selected={activeTab === 'schedule'} onClick={() => setActiveTab('schedule')}><LiaSignalSolid /> Programação semanal</button>
            <button type="button" role="tab" aria-selected={activeTab === 'install'} onClick={() => setActiveTab('install')}><LiaBookSolid /> Instalar servidor</button>
        </nav>
        {activeTab === 'station' && <form className="radio-admin-card" onSubmit={saveConfig}><div className="radio-section-heading"><div><span className="radio-eyebrow">AZURACAST</span><h2>Estação e transmissão</h2><p>Os endereços públicos aparecem no portal. Não informe aqui senhas de encoder nem chaves da API.</p></div></div>
            <div className="radio-config-grid">
                <label>Nome da estação<input value={config.stationName} onChange={event => setConfig({ ...config, stationName: event.target.value })} placeholder="Rádio Câmara" /></label>
                <label>Identificador da estação<input value={config.stationId} onChange={event => setConfig({ ...config, stationId: event.target.value })} placeholder="ID numérico ou nome curto" /></label>
                <label>Endereço do AzuraCast<input type="url" value={config.azuracastBaseUrl} onChange={event => setConfig({ ...config, azuracastBaseUrl: event.target.value })} placeholder="https://radio.exemplo.gov.br" /></label>
                <label>Endereço público do áudio<input type="url" value={config.streamUrl} onChange={event => setConfig({ ...config, streamUrl: event.target.value })} placeholder="https://radio.exemplo.gov.br/listen/radio/radio.mp3" /></label>
            </div>
            <div className="radio-obs-guide"><strong>Áudio ao vivo da sessão</strong><p>O OBS continua com o vídeo. Para o áudio da sessão, use um encoder Icecast (como o BUTT) com a conta de DJ do AzuraCast; o AutoDJ assume quando o encoder desconecta. Não publique usuário/senha do encoder no portal.</p></div>
            {error && <p className="radio-feedback error">{error}</p>}{notice && <p className="radio-feedback success">{notice}</p>}
            <button className="radio-primary-button" disabled={saving || loading}><LiaSaveSolid />{saving ? 'Salvando…' : 'Salvar estação'}</button>
        </form>}
        {activeTab === 'schedule' && <section className="radio-admin-card"><div className="radio-section-heading"><div><span className="radio-eyebrow">GRADE PÚBLICA</span><h2>Programação semanal</h2><p>Cadastre os programas e faixas de horário que serão exibidos na página da rádio.</p></div></div>
            <form className="radio-program-form" onSubmit={addProgram}><label>Nome do programa<input value={program.title} onChange={event => setProgram({ ...program, title: event.target.value })} placeholder="Ex.: Jornal da Câmara" required /></label><label>Apresentação<input value={program.presenter} onChange={event => setProgram({ ...program, presenter: event.target.value })} placeholder="Ex.: Equipe de Comunicação" /></label><div className="radio-time-fields"><label>Início<input type="time" value={program.start} onChange={event => setProgram({ ...program, start: event.target.value })} required /></label><label>Fim<input type="time" value={program.end} onChange={event => setProgram({ ...program, end: event.target.value })} required /></label></div><fieldset><legend>Dias da semana</legend><div className="radio-day-picker">{DAYS.map((day, index) => <label key={day} className={program.days.includes(index) ? 'selected' : ''}><input type="checkbox" checked={program.days.includes(index)} onChange={() => toggleDay(index)} />{day}</label>)}</div></fieldset><button className="radio-secondary-button" type="submit"><LiaPlusSolid /> Adicionar programa</button></form>
            <div className="radio-admin-schedule">{(config.schedule || []).length ? config.schedule.map(item => <article key={item.id}><div><strong>{item.start}–{item.end} · {item.title}</strong><span>{(item.days || []).map(day => DAYS[day]).join(' · ')}{item.presenter ? ` · ${item.presenter}` : ''}</span></div><button type="button" aria-label={`Remover ${item.title}`} onClick={() => removeProgram(item.id)}><LiaTrashSolid /></button></article>) : <p>A grade ainda está vazia.</p>}</div>
            <div className="radio-obs-guide"><strong>Automação da programação</strong><p>Esta grade é exibida no portal. A programação sonora do AutoDJ continua sendo definida pelas playlists e horários da estação AzuraCast; crie lá as playlists correspondentes para que a grade também controle o áudio. A API de cada instalação documenta as operações disponíveis para a versão instalada.</p></div>
            <button className="radio-primary-button" onClick={() => saveConfig()} disabled={saving || loading}><LiaSaveSolid />{saving ? 'Salvando…' : 'Salvar e publicar grade'}</button>
        </section>}
        {activeTab === 'install' && <section className="radio-admin-card radio-install-guide"><div className="radio-section-heading"><div><span className="radio-eyebrow">GUIA DE IMPLANTAÇÃO</span><h2>Instalar o AzuraCast</h2><p>Use o computador pessoal para validar a rádio. Para transmissão oficial, use um servidor ligado 24 horas.</p></div></div>
            <div className="radio-install-grid">
                <article><span>01</span><div><h3>Confira os requisitos</h3><p>O mínimo oficial é CPU compatível com Docker, 2 GB de RAM e 20 GB de disco. É uma configuração no limite; reserve espaço adicional para áudios e cópias de segurança.</p></div></article>
                <article><span>02</span><div><h3>Instale para teste local</h3><p>Instale o Docker Desktop, crie a pasta de dados e rode o instalador oficial no Terminal:</p><pre><code>{'mkdir -p "$HOME/azuracast"\ncd "$HOME/azuracast"\ncurl -fsSL https://raw.githubusercontent.com/AzuraCast/AzuraCast/main/docker.sh -o docker.sh\nchmod a+x docker.sh\n./docker.sh install'}</code></pre><p>Quando terminar, acesse <code>http://localhost</code> e crie o usuário administrador.</p></div></article>
                <article><span>03</span><div><h3>Configure AutoDJ e OBS</h3><p>Crie a estação, envie as músicas e programe as playlists no AzuraCast. Para enviar o áudio da sessão ao vivo, veja o passo a passo de configuração.</p><button type="button" className="radio-secondary-button radio-help-button" onClick={() => setObsHelpOpen(true)}>Abrir instruções do OBS</button></div></article>
                <article><span>04</span><div><h3>Publique no servidor</h3><p>Em produção, use Linux Ubuntu/Debian LTS, IP público estável, domínio com HTTPS, disco persistente e backups. Libere apenas portas necessárias para web/stream e a entrada do encoder.</p></div></article>
                <article><span>05</span><div><h3>Ligue ao portal</h3><p>Na aba <strong>Estação e transmissão</strong>, informe URLs HTTPS públicas da API e do áudio. A grade do portal é informativa por enquanto: replique os horários e playlists no AutoDJ.</p></div></article>
            </div>
            <div className="radio-obs-guide"><strong>Importante</strong><p>O PC pessoal é adequado para testes, mas suspensão, falta de energia ou queda da internet interrompem o sinal. Para a rádio ficar disponível continuamente, o servidor precisa permanecer ligado e acessível. O tráfego de áudio pode ser a principal despesa conforme aumentam os ouvintes.</p></div>
            <div className="radio-guide-links"><a href="https://www.azuracast.com/docs/getting-started/requirements/" target="_blank" rel="noreferrer">Requisitos oficiais</a><a href="https://www.azuracast.com/docs/getting-started/installation/docker/" target="_blank" rel="noreferrer">Instalação Docker</a><a href="https://www.azuracast.com/docs/user-guide/streaming-software/" target="_blank" rel="noreferrer">Configurar o encoder</a><a href="https://www.azuracast.com/docs/administration/ssl-and-lets-encrypt/" target="_blank" rel="noreferrer">HTTPS e certificados</a></div>
        </section>}
        {obsHelpOpen && <div className="radio-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setObsHelpOpen(false); }}>
            <section className="radio-obs-modal" role="dialog" aria-modal="true" aria-labelledby="radio-obs-modal-title">
                <button type="button" className="radio-modal-close" aria-label="Fechar instruções" onClick={() => setObsHelpOpen(false)}>×</button>
                <span className="radio-eyebrow">PASSO 03 · TRANSMISSÃO AO VIVO</span>
                <h2 id="radio-obs-modal-title">Enviar o áudio da sessão para a rádio</h2>
                <p className="radio-modal-intro">O OBS pode continuar transmitindo o vídeo da sessão. Para o áudio entrar no AzuraCast, configure um encoder de áudio compatível com Icecast — por exemplo, o aplicativo gratuito BUTT — usando a saída de áudio do computador ou da mesa de som.</p>
                <ol className="radio-obs-steps">
                    <li><strong>Crie um acesso de transmissão no AzuraCast.</strong><span>Abra a estação e acesse <b>Streamers/DJs</b> (ou contas de DJ). Crie uma conta própria para a transmissão da Câmara e anote os dados de conexão Icecast: servidor/endereço, porta, usuário, senha e nome do mount. Não use nem compartilhe a senha de administrador.</span></li>
                    <li><strong>Prepare a fonte de áudio.</strong><span>Conecte a mesa de som ou saída de áudio usada na sessão ao computador. No encoder, escolha essa entrada como dispositivo de áudio. Se o áudio estiver saindo do OBS, configure uma saída/monitor de áudio do OBS e encaminhe-a ao dispositivo de captura compatível do sistema. Faça um teste local para confirmar que o medidor de áudio se movimenta.</span></li>
                    <li><strong>Cadastre o encoder no BUTT.</strong><span>Instale o BUTT, abra <b>Settings → Server Settings → Add</b>, selecione <b>Icecast</b> e preencha exatamente os dados da conta de DJ: endereço, porta, usuário, senha e mount name. Selecione o dispositivo de áudio da sessão e use formato/bitrate aceitos pela estação.</span></li>
                    <li><strong>Conecte e confira o sinal.</strong><span>Salve a configuração e clique em <b>Connect</b> no BUTT pouco antes de iniciar a sessão. No AzuraCast, confirme que a estação mostra a conexão ao vivo; depois, abra o player público do portal e escute. Ao desconectar o encoder, o AutoDJ deve retomar conforme a configuração da estação.</span></li>
                    <li><strong>Mantenha a transmissão segura.</strong><span>Guarde a senha apenas no encoder e limite o acesso ao computador. O encoder precisa alcançar diretamente a porta indicada pelo AzuraCast; um proxy como Cloudflare pode não encaminhar portas de DJ.</span></li>
                </ol>
                <div className="radio-obs-modal-note"><strong>Importante sobre o OBS</strong><p>A saída de transmissão padrão do OBS é para plataformas de vídeo e não deve ser preenchida com os dados Icecast da estação. Use o OBS para o vídeo e o encoder de áudio para a rádio, alimentado pela mesma mesa/mixagem da sessão. Assim, o áudio da rádio continua independente do destino de vídeo.</p></div>
                <div className="radio-guide-links"><a href="https://www.azuracast.com/docs/user-guide/streaming-software/" target="_blank" rel="noreferrer">Guia de encoder do AzuraCast</a><a href="https://sourceforge.net/projects/butt/" target="_blank" rel="noreferrer">Baixar BUTT</a></div>
            </section>
        </div>}
    </main></div>;
}
