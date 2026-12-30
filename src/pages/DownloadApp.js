import React, { useEffect, useMemo } from 'react';
import { LiaAndroid, LiaApple, LiaExternalLinkAltSolid, LiaMobileAltSolid } from 'react-icons/lia';
import { useSystemControl } from '../contexts/SystemControlContext';

const detectMobileStore = integrations => {
    const userAgent = navigator.userAgent || navigator.vendor || '';
    const isAndroid = /android/i.test(userAgent);
    const isAppleMobile = /iPad|iPhone|iPod/i.test(userAgent)
        || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

    if (isAndroid) return { name: 'Google Play', url: integrations.androidStoreUrl || '' };
    if (isAppleMobile) return { name: 'App Store', url: integrations.iosStoreUrl || '' };
    return null;
};

const DownloadApp = () => {
    const { settings, loading } = useSystemControl();
    const integrations = settings.integrations || {};
    const home = settings.home || {};
    const detectedStore = useMemo(() => detectMobileStore({
        androidStoreUrl: integrations.androidStoreUrl,
        iosStoreUrl: integrations.iosStoreUrl,
    }), [integrations.androidStoreUrl, integrations.iosStoreUrl]);

    useEffect(() => {
        if (loading || !detectedStore?.url) return;
        window.location.replace(detectedStore.url);
    }, [detectedStore, loading]);

    if (loading) {
        return <main className="app-download-page"><section className="app-download-card" aria-live="polite">Carregando o link do aplicativo...</section></main>;
    }

    return (
        <main className="app-download-page">
            <section className="app-download-card">
                {settings.branding?.logoUrl && <img src={settings.branding.logoUrl} alt={settings.branding?.logoAlt || settings.tenant?.name || 'Câmara Municipal'} className="app-download-logo" />}
                <span className="app-download-eyebrow"><LiaMobileAltSolid /> Aplicativo oficial</span>
                <h1>{settings.tenant?.shortName}</h1>
                <p>
                    {detectedStore?.url
                        ? `Abrindo o aplicativo na ${detectedStore.name}...`
                        : detectedStore
                            ? `O link da ${detectedStore.name} ainda não foi configurado.`
                        : 'Escolha a loja do seu dispositivo para baixar o aplicativo da Câmara.'}
                </p>

                {!detectedStore && <div className="app-download-actions">
                    {integrations.iosStoreUrl && <a href={integrations.iosStoreUrl} className="app-store-button apple">
                        <LiaApple />
                        <span><small>Baixar na</small><strong>App Store</strong></span>
                        <LiaExternalLinkAltSolid className="store-external-icon" />
                    </a>}
                    {integrations.androidStoreUrl && <a href={integrations.androidStoreUrl} className="app-store-button android">
                        <LiaAndroid />
                        <span><small>Disponível no</small><strong>Google Play</strong></span>
                        <LiaExternalLinkAltSolid className="store-external-icon" />
                    </a>}
                    {integrations.appDownloadUrl && <a href={integrations.appDownloadUrl} className="app-store-button">{home.footerDownloadLabel || 'Baixar aplicativo'}<LiaExternalLinkAltSolid className="store-external-icon" /></a>}
                </div>}

                {detectedStore?.url && <small className="app-download-fallback">Se o redirecionamento não acontecer, aguarde alguns segundos e tente novamente.</small>}
            </section>
        </main>
    );
};

export default DownloadApp;
