import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { callFirebaseFunction, collection, doc, getDocs, query, serverTimestamp, setDoc, where } from "../../services/firebaseApi.js";
import { LiaCheckCircleSolid, LiaCloudSolid, LiaCogSolid, LiaDatabaseSolid, LiaEnvelopeSolid, LiaImageSolid, LiaKeySolid, LiaLinkSolid, LiaMobileSolid, LiaPaletteSolid, LiaSaveSolid, LiaShieldAltSolid, LiaUploadSolid, LiaUserCogSolid, LiaSyncSolid } from 'react-icons/lia';
import SystemRolePermissions from '../../components/SystemRolePermissions';
import AdminSidebar from '../../components/AdminSidebar';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import './SystemControlAppHome.css';
import '../../components/SystemPageCustomization.css';
import SystemCollectionsManager from '../../components/SystemCollectionsManager';
import { auth, firestore } from "../../services/firebaseApi.js";
import { APP_BOTTOM_BAR_MODULE_IDS, APP_BOTTOM_BAR_OPTIONS, APP_HOME_MODULE_IDS, APP_HOME_SHORTCUT_OPTIONS, buildDefaultModuleSettings, DEFAULT_APP_BOTTOM_BAR_MODULES, DEFAULT_APP_HOME_MODULES, DEFAULT_APP_HOME_SHORTCUTS, DEFAULT_CMS_SETTINGS, normalizeRootEmails, SYSTEM_MODULES } from '../../config/systemModules';
import { useSystemControl } from '../../contexts/SystemControlContext';
import { uploadFileToStorage } from '../../utils/firebaseStorageUtils';
import { convertImageToFavicon } from '../../utils/faviconUtils';
import { DEFAULT_LEGISLATIVE_CONFIGURATION } from '../../services/LegislativeProcessService';
import { JsonNode } from '../../components/ExternalApiManager';
import { fetchExternalIntegration } from '../../utils/externalApiAdapter';

const TABS = [
    { id: 'permissions', label: 'Permissões', icon: LiaShieldAltSolid },
    { id: 'general', label: 'Geral', icon: LiaCogSolid },
    { id: 'modules', label: 'Módulos e páginas', icon: LiaUserCogSolid },
    { id: 'popups', label: 'Pop-ups programados', icon: LiaImageSolid },
    { id: 'design', label: 'Design e cores', icon: LiaPaletteSolid },
    { id: 'branding', label: 'Logomarca', icon: LiaImageSolid },
    { id: 'integrations', label: 'Endpoints e APIs', icon: LiaCloudSolid },
    { id: 'legislative', label: 'API legislativa', icon: LiaCloudSolid },
    { id: 'collections', label: 'Coleções', icon: LiaDatabaseSolid },
    { id: 'updates', label: 'Atualizações', icon: LiaSyncSolid },
    { id: 'notifications', label: 'Notificações e e-mails', icon: LiaEnvelopeSolid },
];
const TENANT_FIELDS = [['name','Nome oficial'],['shortName','Nome curto'],['slug','Identificador da câmara'],['city','Município'],['state','UF'],['portalTitle','Título do portal'],['address','Endereço'],['postalCode','CEP'],['phone','Telefone'],['email','E-mail institucional'],['website','Site institucional']];
const DESIGN_FIELDS = [['primaryColor','Cor principal'],['secondaryColor','Cor secundária'],['buttonColor','Fundo dos botões'],['buttonTextColor','Texto dos botões'],['accentColor','Cor de destaque'],['backgroundColor','Fundo'],['textColor','Texto secundário'],['strongTextColor','Títulos e texto em destaque'],['mutedTextColor','Texto auxiliar']];
const DARK_THEME_FIELDS = [['darkBackgroundColor','Fundo da página'],['darkSurfaceColor','Fundo dos cartões'],['darkRaisedSurfaceColor','Fundo de áreas destacadas'],['darkTextColor','Texto principal'],['darkStrongTextColor','Títulos e texto em destaque'],['darkMutedTextColor','Texto secundário'],['darkBorderColor','Bordas'],['darkInputBackgroundColor','Fundo dos campos'],['darkPrimaryColor','Cor principal e links'],['darkButtonColor','Fundo dos botões'],['darkButtonTextColor','Texto dos botões'],['darkAccentColor','Cor de destaque']];
const BRAND_ASSETS = [
    ['logoUrl','Logomarca principal','Usada na página inicial, login e documentos.'],
    ['compactLogoUrl','Marca compacta','Usada no menu lateral e espaços reduzidos.'],
    ['faviconUrl','Favicon','Envie uma imagem: ela será convertida automaticamente para .ico com tamanhos compatíveis com navegadores.'],
    ['loginCoverUrl','Imagem de login','Imagem de destaque da tela de autenticação.'],
    ['homeHeroUrl','Imagem de capa da Home','Imagem de fundo do destaque principal da página inicial.'],
];
const INTEGRATION_FIELDS = [['publicApiUrl','Endpoint da API pública'],['youtubeApiUrl','Endpoint da TV Câmara'],['appDownloadUrl','Página para baixar o aplicativo'],['androidStoreUrl','Google Play'],['iosStoreUrl','App Store'],['privacyUrl','Política de privacidade'],['supportEmail','E-mail de suporte']];
const API_FEATURES = [['youtube','Integração YouTube'],['notifications','Notificações push'],['email','Envio de e-mails'],['artificialIntelligence','Recursos de inteligência artificial'],['publicBalance','Consulta de saldo público']];
const isSafeHomeLink = value => {
    const link = String(value || '').trim();
    if (link.startsWith('/') && !link.startsWith('//')) return true;
    try { return ['http:', 'https:'].includes(new URL(link).protocol); } catch (_) { return false; }
};
const HOME_TEXT_FIELDS = [
    ['appPopupTitle', 'Título do popup de aplicativos'], ['appPopupDescription', 'Descrição do popup de aplicativos'],
    ['loginLabel', 'Botão Entrar da navegação'], ['signupLabel', 'Botão Cadastrar da navegação'],
    ['heroEyebrow', 'Texto superior do destaque'], ['heroTitle', 'Título principal (use {{nome}}, {{municipio}} ou {{uf}})'],
    ['heroDescription', 'Descrição principal'], ['primaryActionLabel', 'Texto do botão principal'], ['primaryActionPath', 'Rota interna do botão principal'],
    ['secondaryActionLabel', 'Texto do botão secundário'], ['secondaryActionPath', 'Rota interna do botão secundário'],
    ['trustServicesLabel', 'Destaque de serviços'], ['trustAppLabel', 'Destaque do aplicativo'],
    ['panelTitle', 'Título do painel de atalhos'], ['panelSubtitle', 'Descrição do painel'],
    ['servicesEyebrow', 'Texto superior dos serviços'], ['servicesTitle', 'Título dos serviços'], ['servicesDescription', 'Descrição dos serviços'],
    ['balanceEyebrow', 'Identificação do balanço'], ['balanceTitle', 'Título do balanço'], ['balanceDescription', 'Descrição do balanço'],
    ['balancePeriodLabel', 'Rótulo do período'], ['balanceTotalLabel', 'Rótulo do total'],
    ['balanceWaitingLabel', 'Rótulo de aguardando'], ['balanceWaitingDetail', 'Descrição de aguardando'],
    ['balanceScheduledLabel', 'Rótulo de agendados'], ['balanceScheduledDetail', 'Descrição de agendados'],
    ['balanceCompletedLabel', 'Rótulo de concluídos'], ['balanceCompletedDetail', 'Descrição de concluídos'],
    ['tvEyebrow', 'Identificação da TV Câmara'], ['tvTitle', 'Título da TV Câmara'], ['tvDescription', 'Descrição da TV Câmara'],
    ['tvButtonLabel', 'Botão da TV Câmara'], ['tvYoutubeLabel', 'Link do YouTube'], ['tvLoadingLabel', 'Texto de carregamento'],
    ['tvEmptyLabel', 'Texto sem vídeos'], ['tvLatestLabel', 'Rótulo do vídeo mais recente'],
    ['footerDescription', 'Descrição do rodapé (use {{nome}} para a Câmara)'], ['footerContactTitle', 'Título do contato no rodapé'],
    ['footerServicesTitle', 'Título dos serviços no rodapé'], ['footerAppEyebrow', 'Identificação do aplicativo no rodapé'], ['footerAppTitle', 'Título do aplicativo no rodapé'],
    ['footerAppDescription', 'Descrição do aplicativo no rodapé'], ['footerAppleLabel', 'Texto do botão App Store'],
    ['footerGoogleLabel', 'Texto do botão Google Play'], ['footerDownloadLabel', 'Texto do botão de download geral'], ['footerCopyright', 'Texto de direitos autorais'],
];

const SystemControl = () => {
    const { settings } = useSystemControl();
    const [activeTab, setActiveTab] = useState('general');
    const [draft, setDraft] = useState(null);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState('');
    const [uploadError, setUploadError] = useState('');
    const [saveError, setSaveError] = useState('');
    const [saved, setSaved] = useState(false);
    const [moduleConfigId, setModuleConfigId] = useState('');
    const [councilors, setCouncilors] = useState([]);
    const current = useMemo(() => draft || {
        ...DEFAULT_CMS_SETTINGS, ...settings,
        modules: { ...buildDefaultModuleSettings(), ...settings.modules },
        tenant: { ...DEFAULT_CMS_SETTINGS.tenant, ...settings.tenant },
        design: { ...DEFAULT_CMS_SETTINGS.design, ...settings.design },
        branding: { ...DEFAULT_CMS_SETTINGS.branding, ...settings.branding },
        home: {
            ...DEFAULT_CMS_SETTINGS.home,
            ...settings.home,
            services: (() => {
                const items = settings.home?.services || DEFAULT_CMS_SETTINGS.home.services;
                return items.some(item => item.id === 'radioWeb') ? items : [...items, DEFAULT_CMS_SETTINGS.home.services.find(item => item.id === 'radioWeb')];
            })(),
            quickLinks: (() => {
                const items = settings.home?.quickLinks || DEFAULT_CMS_SETTINGS.home.quickLinks;
                return items.some(item => item.id === 'radioWeb') ? items : [...items, DEFAULT_CMS_SETTINGS.home.quickLinks.find(item => item.id === 'radioWeb')];
            })(),
        },
        integrations: { ...DEFAULT_CMS_SETTINGS.integrations, ...settings.integrations, legislativeApi: { ...DEFAULT_CMS_SETTINGS.integrations.legislativeApi, ...settings.integrations?.legislativeApi, fields: { ...DEFAULT_CMS_SETTINGS.integrations.legislativeApi.fields, ...settings.integrations?.legislativeApi?.fields } }, procurementApi: { ...DEFAULT_CMS_SETTINGS.integrations.procurementApi, ...settings.integrations?.procurementApi, fields: { ...DEFAULT_CMS_SETTINGS.integrations.procurementApi.fields, ...settings.integrations?.procurementApi?.fields } } },
        apiFeatures: { ...DEFAULT_CMS_SETTINGS.apiFeatures, ...settings.apiFeatures },
        security: { ...DEFAULT_CMS_SETTINGS.security, ...settings.security },
        updates: { ...DEFAULT_CMS_SETTINGS.updates, ...settings.updates },
        email: { ...DEFAULT_CMS_SETTINGS.email, ...settings.email },
        notificationTemplates: { ...DEFAULT_CMS_SETTINGS.notificationTemplates, ...settings.notificationTemplates },
        legislative: { ...DEFAULT_LEGISLATIVE_CONFIGURATION, ...settings.legislative },
    }, [draft, settings]);

    useEffect(() => {
        getDocs(query(collection(firestore, 'users'), where('tipo', '==', 'Vereador')))
            .then(snapshot => setCouncilors(snapshot.docs.map(item => ({ id: item.id, ...item.data() }))))
            .catch(() => setCouncilors([]));
    }, []);

    const update = (section, field, value) => {
        setSaved(false);
        setDraft(previous => { const base = previous || current; return { ...base, [section]: { ...base[section], [field]: value } }; });
    };
    const updateGlobal = (field, value) => { setSaved(false); setDraft(previous => ({ ...(previous || current), [field]: value })); };
    const updateHomeItem = (listName, index, field, value) => {
        const rows = current.home[listName] || [];
        updateGlobal('home', { ...current.home, [listName]: rows.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item) });
    };
    const addHomeItem = (listName, item) => updateGlobal('home', { ...current.home, [listName]: [...(current.home[listName] || []), { ...item, id: `custom-${Date.now()}` }] });
    const removeHomeItem = (listName, index) => updateGlobal('home', { ...current.home, [listName]: current.home[listName].filter((_, itemIndex) => itemIndex !== index) });
    const moveHomeItem = (listName, index, direction) => {
        const rows = [...(current.home[listName] || [])];
        const nextIndex = index + direction;
        if (nextIndex < 0 || nextIndex >= rows.length) return;
        [rows[index], rows[nextIndex]] = [rows[nextIndex], rows[index]];
        updateGlobal('home', { ...current.home, [listName]: rows });
    };
    const updateRootEmails = value => update('security', 'rootEmails', value.split(/[\n,;]+/).map(email => email.trim()));
    const uploadBrandAsset = async (field, file) => {
        if (!file) return;
        setUploading(field); setUploadError('');
        try {
            const fileToUpload = field === 'faviconUrl' ? await convertImageToFavicon(file) : file;
            const result = await uploadFileToStorage(fileToUpload, `system-control/${current.tenant.slug || 'camara'}/branding`);
            update('branding', field, result.url);
        }
        catch (error) { setUploadError(error.message || 'Não foi possível enviar a imagem.'); }
        finally { setUploading(''); }
    };
    const uploadPopupImage = async (file, popupId) => {
        if (!file) return '';
        setUploading(`popup-${popupId}`); setUploadError('');
        try {
            const result = await uploadFileToStorage(file, `system-control/${current.tenant.slug || 'camara'}/popups`);
            return result.url;
        } catch (error) {
            setUploadError(error.message || 'Não foi possível enviar a imagem do pop-up.');
            return '';
        } finally { setUploading(''); }
    };
    const uploadModulePageImage = async (moduleId, file) => {
        if (!file) return '';
        setUploading(`page-${moduleId}`); setUploadError('');
        try {
            const result = await uploadFileToStorage(file, `system-control/${current.tenant.slug || 'camara'}/pages/${moduleId}`);
            return result.url;
        } catch (error) {
            setUploadError(error.message || 'Não foi possível enviar a imagem da página.');
            return '';
        } finally { setUploading(''); }
    };
    const save = async () => {
        setSaving(true); setSaveError('');
        try {
            const rootEmails = normalizeRootEmails(current.security?.rootEmails);
            if (!rootEmails.length) throw new Error('Informe pelo menos um usuário root válido.');
            const homeModules = current.appHomeModules || DEFAULT_APP_HOME_MODULES;
            const selectedHomeModules = homeModules.filter(Boolean);
            if (!Array.isArray(homeModules) || selectedHomeModules.length < 1 || selectedHomeModules.length > 6 || new Set(selectedHomeModules).size !== selectedHomeModules.length || selectedHomeModules.some(id => !APP_HOME_MODULE_IDS.includes(id) || current.modules[id]?.app === false)) {
                throw new Error('Escolha entre um e seis módulos diferentes e ativos no aplicativo para a página inicial.');
            }
            const bottomBarModules = current.appBottomBarModules || DEFAULT_APP_BOTTOM_BAR_MODULES;
            if (!Array.isArray(bottomBarModules) || bottomBarModules.length !== 3 || new Set(bottomBarModules).size !== 3 || bottomBarModules.some(id => !APP_BOTTOM_BAR_MODULE_IDS.includes(id) || (APP_BOTTOM_BAR_OPTIONS.find(option => option.id === id)?.moduleId && current.modules[APP_BOTTOM_BAR_OPTIONS.find(option => option.id === id).moduleId]?.app === false))) {
                throw new Error('Escolha três módulos diferentes e ativos para os atalhos intermediários da barra inferior.');
            }
            const homeShortcuts = current.appHomeShortcuts || DEFAULT_APP_HOME_SHORTCUTS;
            const selectedHomeShortcuts = homeShortcuts.filter(Boolean);
            if (!Array.isArray(homeShortcuts) || selectedHomeShortcuts.length < 1 || selectedHomeShortcuts.length > 4 || new Set(selectedHomeShortcuts).size !== selectedHomeShortcuts.length || selectedHomeShortcuts.some(id => !APP_HOME_SHORTCUT_OPTIONS.some(option => option.id === id && (!option.moduleId || current.modules[option.moduleId]?.app !== false)))) {
                throw new Error('Escolha entre um e quatro atalhos diferentes e disponíveis para a Home do aplicativo.');
            }
            const customHomeLinks = [...(current.home.services || []), ...(current.home.quickLinks || [])].filter(item => item.isCustom && item.enabled !== false);
            if (customHomeLinks.some(item => !String(item.title || '').trim() || !isSafeHomeLink(item.path))) {
                throw new Error('Complete o título e informe uma rota iniciada por / ou um link http(s) para cada botão personalizado ativo.');
            }
            await setDoc(doc(firestore, 'system-control', 'portal'), { ...current, security: { ...current.security, rootEmails }, schemaVersion: 1, updatedAt: serverTimestamp(), updatedBy: auth.currentUser?.email || '' }, { merge: true });
            setDraft(null); setSaved(true);
            return true;
        } catch (error) {
            setSaveError(error.message || 'Não foi possível salvar as configurações.');
            return false;
        } finally { setSaving(false); }
    };

    return <div className="dashboard-layout"><AdminSidebar /><main className="dashboard-content system-control-page">
        <header className="system-control-header"><div><span><LiaShieldAltSolid /> CMS da Câmara</span><h1>Controle do sistema</h1><p>Personalize a instituição, o portal, o painel administrativo e o aplicativo.</p></div><button onClick={save} disabled={saving}><LiaSaveSolid /> {saving ? 'Salvando...' : 'Salvar configurações'}</button></header>
        <nav className="system-control-tabs" aria-label="Seções de configuração">{TABS.map(tab => { const Icon = tab.icon; return <button key={tab.id} className={activeTab === tab.id ? 'active' : ''} onClick={() => setActiveTab(tab.id)}><Icon />{tab.label}</button>; })}</nav>
        {saved && <div className="system-save-feedback"><LiaCheckCircleSolid /> Configurações salvas e distribuídas para o portal.</div>}
        {saveError && <div className="system-upload-error">{saveError}</div>}
        {uploadError && <div className="system-upload-error" role="alert">{uploadError}</div>}

        {activeTab === 'permissions' && <SystemRolePermissions settings={current} onRolePermissionsChange={value => update('security', 'rolePermissions', value)} onActionPermissionsChange={value => update('security', 'actionPermissions', value)} />}
        {activeTab === 'general' && <>
            <section className="system-control-summary"><article><LiaCogSolid /><div><strong>{SYSTEM_MODULES.length}</strong><span>Módulos configuráveis</span></div></article><article><LiaUserCogSolid /><div><strong>{SYSTEM_MODULES.filter(item => current.modules[item.id]?.admin !== false).length}</strong><span>Ativos no admin</span></div></article><article><LiaMobileSolid /><div><strong>{SYSTEM_MODULES.filter(item => current.modules[item.id]?.app && item.app).length}</strong><span>Ativos no aplicativo</span></div></article></section>
            <SettingsCard title="Identificação da Câmara" description="Esses dados formam a identidade do tenant e permitem reutilizar o projeto em outros municípios."><div className="system-fields-grid">{TENANT_FIELDS.map(([field,label]) => <Field key={field} label={label} value={current.tenant[field]} onChange={value => update('tenant', field, value)} />)}</div></SettingsCard>
            <SettingsCard title="Página inicial do portal" description="Personalize textos, links, destaques e seções da Home para esta instalação.">
                <div className="system-fields-grid">
                    {HOME_TEXT_FIELDS.map(([field, label]) => field.toLowerCase().includes('description') || field.toLowerCase().includes('title')
                        ? <label className="system-field" key={field}><span>{label}</span><textarea rows={field.toLowerCase().includes('description') ? 3 : 2} value={current.home[field] || ''} onChange={event => update('home', field, event.target.value)} /></label>
                        : <Field key={field} label={label} value={current.home[field] || ''} onChange={value => update('home', field, value)} />)}
                </div>
                <div className="home-content-editors">
                    {(current.home.stats || []).map((item, index) => <fieldset key={`stat-${item.id || index}`}><legend>Destaque {index + 1}</legend><div className="system-fields-grid"><Field label="Valor" value={item.value} onChange={value => updateHomeItem('stats', index, 'value', value)} /><Field label="Texto" value={item.label} onChange={value => updateHomeItem('stats', index, 'label', value)} /></div><div className="home-content-item-actions"><button type="button" className="btn-secondary" onClick={() => moveHomeItem('stats', index, -1)} disabled={index === 0}>Mover para cima</button><button type="button" className="btn-secondary" onClick={() => moveHomeItem('stats', index, 1)} disabled={index === current.home.stats.length - 1}>Mover para baixo</button><button type="button" className="btn-secondary" onClick={() => removeHomeItem('stats', index)}>Remover</button></div></fieldset>)}
                    <button type="button" className="btn-secondary home-content-add" onClick={() => addHomeItem('stats', { value: '', label: '' })}>Adicionar destaque</button>
                    {(current.home.services || []).map((item, index) => <fieldset key={`service-${item.id}`}><legend>{item.isCustom ? 'Botão personalizado' : `Serviço ${index + 1}`}{item.id === 'radioWeb' ? ' · Rádio Câmara' : ''}</legend><div className="system-fields-grid"><Field label="Título" value={item.title} onChange={value => updateHomeItem('services', index, 'title', value)} /><Field label="Categoria" value={item.tag} onChange={value => updateHomeItem('services', index, 'tag', value)} /><label className="system-field"><span>Descrição</span><textarea rows="2" value={item.description} onChange={event => updateHomeItem('services', index, 'description', event.target.value)} /></label><Field label="Link ou rota (https:// ou /rota)" value={item.path} onChange={value => updateHomeItem('services', index, 'path', value)} /><label className="system-field"><span>Módulo exigido</span><select value={item.moduleId || ''} onChange={event => updateHomeItem('services', index, 'moduleId', event.target.value)}><option value="">Nenhum</option>{SYSTEM_MODULES.map(module => <option key={module.id} value={module.id}>{module.name}</option>)}</select></label></div><div className="home-content-item-actions"><Switch checked={item.enabled !== false} onChange={value => updateHomeItem('services', index, 'enabled', value)} label="Exibir botão na landing page" />{item.isCustom && <Switch checked={item.showInApp !== false} onChange={value => updateHomeItem('services', index, 'showInApp', value)} label="Exibir também no aplicativo" />}<button type="button" className="btn-secondary" onClick={() => moveHomeItem('services', index, -1)} disabled={index === 0}>Mover para cima</button><button type="button" className="btn-secondary" onClick={() => moveHomeItem('services', index, 1)} disabled={index === current.home.services.length - 1}>Mover para baixo</button><button type="button" className="btn-secondary" onClick={() => removeHomeItem('services', index)}>Remover</button></div></fieldset>)}
                    <button type="button" className="btn-secondary home-content-add" onClick={() => addHomeItem('services', { isCustom: true, showInApp: true, enabled: true, title: '', tag: 'Personalizado', description: '', path: '' })}>Adicionar botão personalizado</button>
                    {(current.home.quickLinks || []).map((item, index) => <fieldset key={`quick-${item.id}`}><legend>{item.isCustom ? 'Link personalizado' : `Atalho ${index + 1}`}{item.id === 'radioWeb' ? ' · Rádio Câmara' : ''}</legend><div className="system-fields-grid"><Field label="Título" value={item.title} onChange={value => updateHomeItem('quickLinks', index, 'title', value)} /><Field label="Descrição" value={item.text} onChange={value => updateHomeItem('quickLinks', index, 'text', value)} /><Field label="Link ou rota (https:// ou /rota)" value={item.path} onChange={value => updateHomeItem('quickLinks', index, 'path', value)} /><label className="system-field"><span>Módulo exigido</span><select value={item.moduleId || ''} onChange={event => updateHomeItem('quickLinks', index, 'moduleId', event.target.value)}><option value="">Nenhum</option>{SYSTEM_MODULES.map(module => <option key={module.id} value={module.id}>{module.name}</option>)}</select></label></div><div className="home-content-item-actions"><Switch checked={item.enabled !== false} onChange={value => updateHomeItem('quickLinks', index, 'enabled', value)} label="Exibir atalho na landing page" />{item.isCustom && <Switch checked={item.showInApp !== false} onChange={value => updateHomeItem('quickLinks', index, 'showInApp', value)} label="Exibir também no aplicativo" />}<button type="button" className="btn-secondary" onClick={() => moveHomeItem('quickLinks', index, -1)} disabled={index === 0}>Mover para cima</button><button type="button" className="btn-secondary" onClick={() => moveHomeItem('quickLinks', index, 1)} disabled={index === current.home.quickLinks.length - 1}>Mover para baixo</button><button type="button" className="btn-secondary" onClick={() => removeHomeItem('quickLinks', index)}>Remover</button></div></fieldset>)}
                    <button type="button" className="btn-secondary home-content-add" onClick={() => addHomeItem('quickLinks', { isCustom: true, showInApp: true, enabled: true, title: '', text: '', path: '' })}>Adicionar link personalizado</button>
                </div>
                <div className="system-api-grid home-section-toggles">
                    {[
                        ['appPopupEnabled', 'Popup para baixar o aplicativo'], ['showStats', 'Indicadores de destaque'], ['showServices', 'Serviços essenciais'],
                        ['showBalance', 'Balanço do cidadão'], ['showTv', 'TV Câmara'], ['showNews', 'Notícias'], ['showCouncilors', 'Vereadores'],
                    ].map(([field, label]) => {
                        const hasDownloadLink = [current.integrations.iosStoreUrl, current.integrations.androidStoreUrl, current.integrations.appDownloadUrl].some(url => String(url || '').trim());
                        const requiresDownloadLink = field === 'appPopupEnabled';
                        const unavailable = requiresDownloadLink && !hasDownloadLink;
                        return <article key={field}><div><strong>{label}</strong><small>{unavailable ? 'Configure um link de download em Endpoints e APIs' : current.home[field] ? 'Exibido' : 'Oculto'}</small></div><Switch checked={!unavailable && Boolean(current.home[field])} disabled={unavailable} onChange={value => update('home', field, value)} /></article>;
                    })}
                </div>
                <p className="system-security-note">Os links da App Store, Google Play e página de download são configurados em <b>Endpoints e APIs</b>. O popup só aparece quando ao menos um link estiver preenchido.</p>
            </SettingsCard>
            <SettingsCard title="Usuários root" description="Estes usuários podem acessar o controle do sistema e administrar toda a instalação."><label className="system-field"><span>E-mails dos usuários root</span><textarea value={(current.security?.rootEmails || []).join('\n')} onChange={event => updateRootEmails(event.target.value)} placeholder="administrador@camara.gov.br" rows="4" /><small>Informe um e-mail por linha. Mantenha ao menos um usuário root ativo.</small></label></SettingsCard>
            <section className="data-card system-global-card"><div><h2>Funcionamento geral</h2><p>Defina um aviso de manutenção compartilhado com o portal e o aplicativo.</p></div><Switch checked={Boolean(current.maintenance)} onChange={value => updateGlobal('maintenance', value)} label="Modo manutenção" /><textarea value={current.maintenanceMessage || ''} onChange={event => updateGlobal('maintenanceMessage', event.target.value)} placeholder="Mensagem exibida durante a manutenção" rows="2" /></section>
        </>}

        {activeTab === 'modules' && <section className="data-card system-modules-card">
            <SectionHeader title="Páginas e módulos" description="Desative uma superfície para ocultar atalhos e impedir o acesso pela rota. Use a engrenagem para definir parâmetros próprios de cada módulo." />
            <div className="system-module-head"><span>Módulo</span><span>Admin</span><span>Portal</span><span>Aplicativo</span><span aria-label="Configurações"><LiaCogSolid /></span></div>
            <div className="system-module-list">{SYSTEM_MODULES.map(module => <article key={module.id}><div><strong>{module.name}</strong><small>{module.description}</small></div>{['admin','portal','app'].map(surface => <Switch key={surface} compact disabled={surface === 'app' && !module.app} checked={surface === 'app' && !module.app ? false : current.modules[module.id]?.[surface] !== false} onChange={value => update('modules', module.id, { ...current.modules[module.id], [surface]: value })} />)}<button type="button" className="btn-secondary system-module-config-button" aria-label={`Configurar ${module.name}`} title={`Configurar ${module.name}`} onClick={() => setModuleConfigId(module.id)}><LiaCogSolid /></button></article>)}</div>
            <div className="system-app-home-config">
                <h3>Serviços da Home do aplicativo</h3>
                <p>Escolha entre um e seis serviços ativos. Deixe os demais espaços vazios quando necessário.</p>
                <div className="system-app-home-slots">{Array.from({ length: 6 }, (_, index) => <label key={index}>
                    <span>{index + 1}º atalho</span>
                    <select value={(current.appHomeModules || DEFAULT_APP_HOME_MODULES)[index] || ''} onChange={event => {
                        const next = [...(current.appHomeModules || DEFAULT_APP_HOME_MODULES)];
                        next[index] = event.target.value;
                        updateGlobal('appHomeModules', next);
                    }}>
                        <option value="">Selecione um módulo</option>
                        {APP_HOME_MODULE_IDS.map(id => <option key={id} value={id} disabled={current.modules[id]?.app === false || ((current.appHomeModules || DEFAULT_APP_HOME_MODULES).includes(id) && (current.appHomeModules || DEFAULT_APP_HOME_MODULES)[index] !== id)}>{SYSTEM_MODULES.find(module => module.id === id)?.name || id}</option>)}
                    </select>
                </label>)}</div>
            </div>
            <div className="system-app-home-config">
                <h3>Atalhos rápidos da Home</h3>
                <p>Escolha de um a quatro ações exibidas logo após os serviços. Deixe os demais espaços vazios quando necessário.</p>
                <div className="system-app-home-slots">{Array.from({ length: 4 }, (_, index) => <label key={index}>
                    <span>{index + 1}º atalho</span>
                    <select value={(current.appHomeShortcuts || DEFAULT_APP_HOME_SHORTCUTS)[index] || ''} onChange={event => {
                        const next = [...(current.appHomeShortcuts || DEFAULT_APP_HOME_SHORTCUTS)];
                        next[index] = event.target.value;
                        updateGlobal('appHomeShortcuts', next);
                    }}>
                        <option value="">Selecione um atalho</option>
                        {APP_HOME_SHORTCUT_OPTIONS.map(option => <option key={option.id} value={option.id} disabled={(option.moduleId && current.modules[option.moduleId]?.app === false) || ((current.appHomeShortcuts || DEFAULT_APP_HOME_SHORTCUTS).includes(option.id) && (current.appHomeShortcuts || DEFAULT_APP_HOME_SHORTCUTS)[index] !== option.id)}>{option.name}</option>)}
                    </select>
                </label>)}</div>
            </div>
            <div className="system-app-home-config">
                <h3>Atalhos da barra inferior do aplicativo</h3>
                <p>Início e Perfil são fixos. Escolha os três atalhos intermediários exibidos entre eles, na ordem desejada.</p>
                <div className="system-app-home-slots system-app-bottom-bar-slots">
                    <label><span>1º item · fixo</span><input value="Início" disabled /></label>
                    {Array.from({ length: 3 }, (_, index) => <label key={index}>
                        <span>{index + 2}º item</span>
                        <select value={(current.appBottomBarModules || DEFAULT_APP_BOTTOM_BAR_MODULES)[index] || ''} onChange={event => {
                            const next = [...(current.appBottomBarModules || DEFAULT_APP_BOTTOM_BAR_MODULES)];
                            next[index] = event.target.value;
                            updateGlobal('appBottomBarModules', next);
                        }}>
                            <option value="">Selecione um módulo</option>
                            {APP_BOTTOM_BAR_OPTIONS.map(option => <option key={option.id} value={option.id} disabled={(option.moduleId && current.modules[option.moduleId]?.app === false) || ((current.appBottomBarModules || DEFAULT_APP_BOTTOM_BAR_MODULES).includes(option.id) && (current.appBottomBarModules || DEFAULT_APP_BOTTOM_BAR_MODULES)[index] !== option.id)}>{option.name}</option>)}
                        </select>
                    </label>)}
                    <label><span>5º item · fixo</span><input value="Perfil" disabled /></label>
                </div>
            </div>
        </section>}

        {activeTab === 'popups' && <PopupManager popups={current.popups || []} modules={SYSTEM_MODULES} uploading={uploading} onUpload={uploadPopupImage} onChange={value => updateGlobal('popups', value)} />}

        {activeTab === 'design' && <SettingsCard title="Design e cores" description="Personalize as cores dos temas claro e escuro do portal e do aplicativo instalado.">
            <div className="system-design-layout">
                <div className="system-fields-grid colors">{DESIGN_FIELDS.map(([field,label]) => <label key={field} className="system-field"><span>{label} · tema claro</span><div className="system-color-field"><input type="color" value={current.design[field]} onChange={event => update('design',field,event.target.value)} /><input value={current.design[field]} onChange={event => update('design',field,event.target.value)} /></div></label>)}<Field label="Arredondamento dos componentes" type="number" value={current.design.borderRadius} onChange={value => update('design','borderRadius',Number(value))} /><Field label="Família tipográfica" value={current.design.fontFamily} onChange={value => update('design','fontFamily',value)} /></div>
                <div className="system-theme-preview" style={{ '--preview-primary': current.design.primaryColor, '--preview-button': current.design.buttonColor || current.design.primaryColor, '--preview-button-text': current.design.buttonTextColor || '#ffffff', '--preview-secondary': current.design.mutedTextColor || current.design.textColor, '--preview-accent': current.design.accentColor, '--preview-bg': current.design.backgroundColor, '--preview-text': current.design.textColor, '--preview-title': current.design.strongTextColor || current.design.textColor, '--preview-muted': current.design.mutedTextColor || current.design.textColor, '--preview-radius': `${current.design.borderRadius}px` }}><span>Pré-visualização · tema claro</span><h3>{current.tenant.portalTitle}</h3><p>Identidade visual da {current.tenant.shortName}.</p><button>Botão principal</button><b>Informação em destaque</b></div>
            </div>
            <div className="system-dark-design-section"><div><h3>Cores do tema escuro</h3><p>Defina as cores do portal e do aplicativo instalado quando o tema escuro estiver ativo. O mesmo conjunto será aplicado nas duas versões.</p></div><div className="system-dark-design-layout"><div className="system-fields-grid colors">{DARK_THEME_FIELDS.map(([field,label]) => <label key={field} className="system-field"><span>{label}</span><div className="system-color-field"><input type="color" value={current.design[field] || '#000000'} onChange={event => update('design',field,event.target.value)} /><input value={current.design[field] || ''} onChange={event => update('design',field,event.target.value)} /></div></label>)}</div><div className="system-theme-preview is-dark-preview" style={{ '--preview-primary': current.design.darkPrimaryColor, '--preview-button': current.design.darkButtonColor || current.design.darkPrimaryColor, '--preview-button-text': current.design.darkButtonTextColor || '#ffffff', '--preview-secondary': current.design.darkMutedTextColor, '--preview-accent': current.design.darkAccentColor, '--preview-bg': current.design.darkBackgroundColor, '--preview-text': current.design.darkTextColor, '--preview-title': current.design.darkStrongTextColor, '--preview-muted': current.design.darkMutedTextColor, '--preview-radius': `${current.design.borderRadius}px` }}><span>Pré-visualização · tema escuro no portal e app</span><h3>{current.tenant.portalTitle}</h3><p>Identidade visual da {current.tenant.shortName}.</p><button>Botão principal</button><b>Informação em destaque</b></div></div></div>
        </SettingsCard>}

        {activeTab === 'branding' && <SettingsCard title="Logomarca e imagens" description="Envie cada arquivo diretamente para o Firebase Storage. Limite de 5 MB por imagem."><div className="system-brand-assets">{BRAND_ASSETS.map(([field,label,description]) => <article key={field}><div className={`system-brand-thumbnail ${['loginCoverUrl', 'homeHeroUrl'].includes(field) ? 'cover' : ''}`}>{current.branding[field] ? <img src={current.branding[field]} alt={label} /> : <LiaImageSolid />}</div><div><strong>{label}</strong><span>{description}</span>{current.branding[field] && <small>Imagem carregada</small>}</div><label className="system-upload-button"><LiaUploadSolid />{uploading === field ? 'Enviando...' : current.branding[field] ? 'Substituir arquivo' : 'Selecionar arquivo'}<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon" disabled={Boolean(uploading)} onChange={event => uploadBrandAsset(field,event.target.files?.[0])} /></label></article>)}</div>{uploadError && <p className="system-upload-error">{uploadError}</p>}<div className="system-fields-grid branding-meta"><Field label="Descrição acessível da logomarca" value={current.branding.logoAlt} onChange={value => update('branding','logoAlt',value)} /></div></SettingsCard>}

        {activeTab === 'integrations' && <><SettingsCard title="Endpoints públicos" description="URLs consumidas pelo portal e pelo aplicativo. Chaves secretas permanecem nas variáveis protegidas das Cloud Functions."><div className="system-fields-grid">{INTEGRATION_FIELDS.map(([field,label]) => <Field key={field} label={label} type={field === 'supportEmail' ? 'email' : 'url'} value={current.integrations[field]} onChange={value => update('integrations',field,value)} />)}</div></SettingsCard><SettingsCard title="E-mail institucional" description="Configure o endereço usado nas mensagens transacionais, como boas-vindas e avisos de documentos prontos."><div className="system-email-status"><LiaEnvelopeSolid /><div><strong>{current.email.enabled ? 'Envio habilitado' : 'Envio desabilitado'}</strong><span>Provedor atual: Cloudflare Email Routing + Cloud Functions</span></div><Switch checked={Boolean(current.email.enabled)} onChange={value => update('email','enabled',value)} label="Ativo" /></div><div className="system-fields-grid"><label className="system-field"><span>Provedor</span><select value={current.email.provider} onChange={event => update('email','provider',event.target.value)}><option value="cloudflare">Cloudflare Email Routing</option><option value="smtp">SMTP externo</option><option value="sendgrid">SendGrid</option><option value="resend">Resend</option></select></label><Field label="Domínio de envio" value={current.email.domain} onChange={value => update('email','domain',value)} placeholder="camara.gov.br" /><Field label="Nome do remetente" value={current.email.senderName} onChange={value => update('email','senderName',value)} placeholder="Câmara Municipal" /><Field label="E-mail do remetente" type="email" value={current.email.senderEmail} onChange={value => update('email','senderEmail',value)} placeholder="nao-responda@camara.gov.br" /><Field label="E-mail para respostas" type="email" value={current.email.replyTo} onChange={value => update('email','replyTo',value)} placeholder="atendimento@camara.gov.br" /><Field label="Endereço de roteamento Cloudflare" type="email" value={current.email.routingAddress} onChange={value => update('email','routingAddress',value)} placeholder="caixa@provedor.com" /><Field label="Endpoint da Cloud Function de e-mail" type="url" value={current.email.functionsEndpoint} onChange={value => update('email','functionsEndpoint',value)} placeholder="https://us-central1-projeto.cloudfunctions.net/sendEmail" /></div><div className="system-email-instructions"><strong>Configuração no gerenciador do domínio</strong><ol><li>Adicione o domínio no Cloudflare e altere no registrador os nameservers para os informados pelo Cloudflare.</li><li>Em <b>Email Routing</b>, crie o endereço personalizado e confirme o endereço de destino.</li><li>No DNS, mantenha os registros MX e TXT/SPF fornecidos pelo Cloudflare. Remova MX conflitantes do provedor anterior.</li><li>Configure DKIM e DMARC conforme os valores fornecidos pelo serviço que efetivamente envia as mensagens.</li><li>Salve o domínio e o remetente nesta tela. Tokens, chaves SMTP e secrets ficam nas variáveis protegidas das Functions.</li></ol><label className="system-email-verify"><input type="checkbox" checked={Boolean(current.email.dnsVerified)} onChange={event => update('email','dnsVerified',event.target.checked)} /> DNS e roteamento verificados no Cloudflare</label></div></SettingsCard><SettingsCard title="Serviços e APIs" description="Controle quais integrações podem ser utilizadas pelas interfaces."><div className="system-api-grid">{API_FEATURES.map(([field,label]) => <article key={field}><div><strong>{label}</strong><small>{current.apiFeatures[field] ? 'Disponível' : 'Desativado'}</small></div><Switch checked={Boolean(current.apiFeatures[field])} onChange={value => update('apiFeatures',field,value)} /></article>)}</div><p className="system-security-note"><LiaShieldAltSolid /> Tokens, senhas e chaves privadas devem ser configurados como secrets das Cloud Functions e nunca salvos neste documento.</p></SettingsCard></>}
        {activeTab === 'integrations' && <ProcurementApiSettings value={current.integrations.procurementApi} onChange={value => update('integrations', 'procurementApi', value)} />}
        {activeTab === 'legislative' && <LegislativeApiSettings value={current.integrations.legislativeApi} onChange={value => update('integrations', 'legislativeApi', value)} />}
        {activeTab === 'updates' && <SettingsCard title="Atualizações do núcleo" description="Configure como esta instalação acompanha as mudanças publicadas no repositório base da Blu Câmara."><div className="system-update-status"><LiaSyncSolid /><div><strong>Sincronização por Pull Request</strong><span>O workflow semanal compara este clone com o núcleo e abre uma revisão no GitHub.</span></div><Switch checked={current.updates.enabled !== false} onChange={value => update('updates','enabled',value)} label="Ativa" /></div><div className="system-fields-grid"><Field label="Repositório do núcleo (owner/repository)" value={current.updates.upstream} onChange={value => update('updates','upstream',value)} /><label className="system-field"><span>Frequência</span><select value={current.updates.schedule} onChange={event => update('updates','schedule',event.target.value)}><option value="weekly">Semanal</option><option value="daily">Diária</option><option value="manual">Somente manual</option></select></label><Field label="Comando de deploy após merge" value={current.updates.deployCommand} onChange={value => update('updates','deployCommand',value)} /></div><div className="system-api-grid"><article><div><strong>Merge automático</strong><small>{current.updates.autoMerge ? 'Ativado no GitHub' : 'Requer revisão'}</small></div><Switch checked={Boolean(current.updates.autoMerge)} onChange={value => update('updates','autoMerge',value)} /></article><article><div><strong>Publicar após merge</strong><small>{current.updates.deployOnMerge ? 'Pipeline de deploy necessário' : 'Deploy manual'}</small></div><Switch checked={Boolean(current.updates.deployOnMerge)} onChange={value => update('updates','deployOnMerge',value)} /></article></div><div className="system-update-instructions"><strong>Configuração necessária no GitHub</strong><p>O CMS salva as preferências desta instalação. Para o workflow atuar, configure a variável do repositório:</p><code>BLU_PLATFORM_UPSTREAM={current.updates.upstream || 'owner/repository'}</code><p>Se o merge automático estiver ativo, também defina <code>BLU_PLATFORM_AUTO_MERGE=true</code> e habilite <b>Allow auto-merge</b>. O workflow está em <code>.github/workflows/sync-platform.yml</code>.</p></div></SettingsCard>}
        {activeTab === 'notifications' && <NotificationEditor templates={current.notificationTemplates} onChange={value => updateGlobal('notificationTemplates', value)} />}
        {activeTab === 'collections' && <SystemCollectionsManager externalApis={current.externalApis || []} onExternalApisChange={value => updateGlobal('externalApis', value)} />}
        {moduleConfigId && moduleConfigId !== 'tvCamara' && <ModuleConfigModal module={SYSTEM_MODULES.find(item => item.id === moduleConfigId)} settings={current} councilors={councilors} uploading={uploading} onUploadPageImage={uploadModulePageImage} onChange={(section, value) => section === 'legislative' || section === 'email' ? updateGlobal(section, value) : section === 'youtube' ? update('modules', moduleConfigId, { ...current.modules[moduleConfigId], youtube: value }) : update('modules', moduleConfigId, value)} onClose={() => setModuleConfigId('')} />}
        {moduleConfigId === 'tvCamara' && <TvCamaraModuleConfigModal value={current.modules.tvCamara || {}} uploading={uploading} onUploadPageImage={uploadModulePageImage} onChange={value => update('modules', 'tvCamara', value)} onSaveSystemControl={save} onClose={() => setModuleConfigId('')} />}
    </main></div>;
};

const SectionHeader = ({ title, description }) => <div className="card-header"><div><h2>{title}</h2><p>{description}</p></div></div>;
const SettingsCard = ({ title, description, children }) => <section className="data-card system-settings-card"><SectionHeader title={title} description={description} />{children}</section>;
const Field = ({ label, value = '', onChange, type = 'text', placeholder }) => <label className="system-field"><span>{label}</span><input type={type} value={value} placeholder={placeholder} onChange={event => onChange(event.target.value)} /></label>;

const PageCustomizationEditor = ({ module, value = {}, onChange, uploading, onUpload }) => {
    const patch = next => onChange({ ...value, ...next });
    const uploadImage = async file => {
        const imageUrl = await onUpload(module.id, file);
        if (imageUrl) patch({ imageUrl });
    };
    return <section className="system-module-config-form system-page-customization-form">
        <div><h3>Personalização da página</h3><p>Defina a apresentação pública deste módulo. As cores e a imagem são aplicadas à página correspondente do portal.</p></div>
        <div className="system-fields-grid">
            <Field label="Título do cabeçalho" value={value.title || ''} onChange={title => patch({ title })} />
            <label className="system-field"><span>Texto de abertura</span><textarea rows="3" value={value.description || ''} onChange={event => patch({ description: event.target.value })} /></label>
            {['primaryColor', 'accentColor', 'backgroundColor', 'textColor'].map((field, index) => {
                const labels = ['Cor principal da página', 'Cor de destaque', 'Fundo da página', 'Cor do texto'];
                const fallback = ['#0b5c91', '#45b7d1', '#f3f8fe', '#17324f'][index];
                return <label className="system-field" key={field}><span>{labels[index]}</span><div className="system-color-field"><input type="color" value={value[field] || fallback} onChange={event => patch({ [field]: event.target.value })} /><input value={value[field] || ''} onChange={event => patch({ [field]: event.target.value })} placeholder={fallback} /></div></label>;
            })}
        </div>
        <label className="system-upload-button"><LiaUploadSolid />{uploading === `page-${module.id}` ? 'Enviando...' : value.imageUrl ? 'Substituir imagem de capa' : 'Adicionar imagem de capa'}<input type="file" accept="image/png,image/jpeg,image/webp" disabled={Boolean(uploading)} onChange={event => { uploadImage(event.target.files?.[0]); event.target.value = ''; }} /></label>
        {value.imageUrl && <><img className="system-popup-image-preview" src={value.imageUrl} alt="Prévia da imagem de capa" /><button type="button" className="btn-secondary system-popup-remove" onClick={() => patch({ imageUrl: '' })}>Remover imagem</button></>}
        <Switch checked={Boolean(value.showHeader)} onChange={showHeader => patch({ showHeader })} label="Exibir este cabeçalho na página do portal" />
        <div className="system-page-customization-preview" style={{ '--preview-primary': value.primaryColor || '#0b5c91', '--preview-accent': value.accentColor || '#bfeaff', '--preview-text': value.textColor || '#ffffff', backgroundImage: value.imageUrl ? `linear-gradient(110deg, color-mix(in srgb, ${value.primaryColor || '#0b5c91'} 88%, transparent), rgba(9, 28, 50, .58)), url("${value.imageUrl}")` : undefined }}><span>{module.name}</span><strong>{value.title || module.name}</strong><p>{value.description || module.description}</p></div>
    </section>;
};
const LEGISLATIVE_FIELDS = [
    ['id', 'Identificador externo'], ['name', 'Nome'],
    ['cargo', 'Nome parlamentar / cargo'], ['party', 'Partido'],
    ['photo', 'Foto'], ['email', 'E-mail'],
    ['userId', 'UID do usuário no portal, se existir'],
    ['summary', 'Biografia ou resumo'], ['materias', 'Matérias'],
    ['comissoes', 'Comissões'],
];
const LegislativeApiSettings = ({ value, onChange }) => {
    const patch = (field, next) => onChange({ ...value, [field]: next });
    const patchField = (field, next) => patch('fields', {
        ...(value.fields || {}), [field]: next,
    });
    const [selectedField, setSelectedField] = useState('name');
    const [testState, setTestState] = useState({
        loading: false, error: '', raw: null, sample: null, data: null,
    });
    const mappings = LEGISLATIVE_FIELDS.map(([targetField]) => ({
        targetField, sourceField: value.fields?.[targetField] || '', type: 'string',
    }));
    const test = async () => {
        if (!value.url) return;
        setTestState({ loading: true, error: '', raw: null, sample: null, data: null });
        try {
            const result = await fetchExternalIntegration({
                target: 'legislativeApi', url: value.url,
                responsePath: value.responsePath, mappings,
            }, { preview: true });
            if (!value.responsePath && result.responsePath) {
                patch('responsePath', result.responsePath);
            }
            setTestState({ loading: false, error: '', ...result });
        } catch (error) {
            setTestState({ loading: false, error: error.message,
                raw: null, sample: null, data: null });
        }
    };
    const selectPath = path => patchField(selectedField, path);
    const rawJson = testState.raw === null ? '' : JSON.stringify(testState.raw, null, 2);
    return <>
        <SettingsCard title="Fonte de vereadores" description="Use SAPL ou um sistema legislativo próprio como fonte de leitura. O cadastro interno permanece como contingência quando a API estiver desativada ou indisponível.">
            <div className="system-email-status"><LiaCloudSolid /><div><strong>{value.enabled ? 'Leitura externa ativada' : 'Usando cadastro interno'}</strong><span>APIs com autenticação devem ser publicadas por um proxy seguro; não informe tokens nesta tela.</span></div><Switch checked={Boolean(value.enabled)} onChange={checked => patch('enabled', checked)} label="Ativar API legislativa" /></div>
            <div className="system-fields-grid"><label className="system-field"><span>Fornecedor</span><select value={value.provider || 'sapl'} onChange={event => patch('provider', event.target.value)}><option value="sapl">SAPL</option><option value="proprio">Sistema legislativo próprio</option></select></label><Field label="URL da lista de vereadores" type="url" value={value.url || ''} onChange={next => { patch('url', next); setTestState({ loading: false, error: '', raw: null, sample: null, data: null }); }} /><Field label="Caminho da lista na resposta" value={value.responsePath || ''} onChange={next => patch('responsePath', next)} placeholder="Detectado automaticamente ou informe, por exemplo, results" /></div>
            <footer className="external-api-actions"><button type="button" onClick={test} disabled={!value.url || testState.loading}><LiaCloudSolid /> {testState.loading ? 'Lendo JSON...' : 'Ler / atualizar JSON'}</button><span>Informe a URL, leia a resposta e clique nos valores para mapear os campos.</span></footer>
            {testState.error && <div className="system-firebase-validation error">{testState.error}</div>}
            {testState.raw !== null && <div className="external-api-preview"><span>JSON recebido · selecionado: {LEGISLATIVE_FIELDS.find(([field]) => field === selectedField)?.[1]}</span><div className="external-json-viewer"><div className="external-json-sample"><h4>Amostra do primeiro registro</h4>{testState.sample && <JsonNode value={testState.sample} onSelect={selectPath} selectedPath={value.fields?.[selectedField] || ''} />}</div><details className="external-json-raw"><summary>Ver resposta JSON completa</summary><pre>{rawJson.slice(0, 200000)}</pre></details></div><div className="external-api-mapped-preview"><strong>Prévia dos campos mapeados</strong><pre>{JSON.stringify(testState.data, null, 2)}</pre></div></div>}
        </SettingsCard>
        <SettingsCard title="Mapeamento de campos" description="Selecione um campo de destino e clique no valor correspondente no JSON. Os caminhos também podem ser digitados manualmente.">
            <div className="system-fields-grid">{LEGISLATIVE_FIELDS.map(([field, label]) => <label key={field} className={`system-field ${selectedField === field ? 'external-legislative-field-selected' : ''}`} onClick={() => setSelectedField(field)}><span>{label}</span><input value={value.fields?.[field] || ''} onFocus={() => setSelectedField(field)} onChange={event => patchField(field, event.target.value)} placeholder={`Caminho JSON para ${label.toLowerCase()}`} /></label>)}</div>
        </SettingsCard>
    </>;
};
const ProcurementApiSettings = ({ value, onChange }) => {
    const patch = next => onChange({ ...value, ...next });
    const patchField = (field, next) => patch({ fields: { ...value.fields, [field]: next } });
    const fields = [['id', 'Identificador'], ['number', 'Número/edital'], ['object', 'Objeto'], ['supplier', 'Fornecedor'], ['value', 'Valor'], ['status', 'Situação'], ['startDate', 'Data de abertura'], ['endDate', 'Data de encerramento'], ['detailUrl', 'URL de detalhes']];
    return <SettingsCard title="API de licitações" description="A consulta do PNCP é filtrada pelo CNPJ do órgão. O portal e o aplicativo só devem exibir contratações pertencentes a esta Câmara."><div className="system-email-status"><LiaCloudSolid /><div><strong>{value.enabled ? 'Consulta habilitada' : 'Consulta desabilitada'}</strong><span>A configuração publicada será compartilhada pelo portal e pelo aplicativo.</span></div><Switch checked={Boolean(value.enabled)} onChange={enabled => patch({ enabled })} label="Ativar API" /></div><div className="system-fields-grid"><Field label="Provedor" value={value.provider || ''} onChange={provider => patch({ provider })} placeholder="PNCP" /><Field label="CNPJ do órgão no PNCP" value={value.organizationCnpj || ''} onChange={organizationCnpj => patch({ organizationCnpj: organizationCnpj.replace(/\D/g, '').slice(0, 14) })} placeholder="35076017000107" /><Field label="URL da API" type="url" value={value.url || ''} onChange={url => patch({ url })} placeholder="https://pncp.gov.br/api/consulta/v1/orgaos/{cnpj}/compras" /><Field label="Caminho da lista na resposta" value={value.responsePath || ''} onChange={responsePath => patch({ responsePath })} placeholder="data.items" /></div><div className="system-fields-grid">{fields.map(([field, label]) => <Field key={field} label={label} value={value.fields?.[field] || ''} onChange={next => patchField(field, next)} placeholder="caminho.na.resposta" />)}</div><p className="system-security-note"><LiaShieldAltSolid /> A URL usa o marcador <code>{'{cnpj}'}</code>; o adaptador deve substituí-lo pelo CNPJ configurado antes da consulta. Não informe tokens ou chaves na URL.</p></SettingsCard>;
};
const Switch = ({ checked, onChange, label = '', disabled = false, compact = false }) => <label className={`system-switch ${compact ? 'compact' : ''}`}><input type="checkbox" disabled={disabled} checked={checked} onChange={event => onChange(event.target.checked)} /><span />{label}</label>;

const TvCamaraYoutubeSettings = ({ value, onChange }) => <section>
    <h3><LiaLinkSolid /> Canal e playlist do YouTube</h3>
    <p>Os identificadores serão usados pelo portal para carregar e sincronizar os vídeos. Salve as alterações em “Salvar configurações” no Controle do Sistema.</p>
    <div className="system-fields-grid">
        <label className="system-field">
            <span>ID do canal</span>
            <input value={value.channelId || ''} onChange={event => onChange({ ...value, channelId: event.target.value.trim() })} placeholder="UC seguido pelo identificador do canal" autoComplete="off" spellCheck="false" />
        </label>
        <label className="system-field">
            <span>ID da playlist</span>
            <input value={value.playlistId || ''} onChange={event => onChange({ ...value, playlistId: event.target.value.trim() })} placeholder="ID exibido após list= na URL da playlist" autoComplete="off" spellCheck="false" />
        </label>
    </div>
    <small>As credenciais privadas são configuradas abaixo e armazenadas no Secret Manager. Nunca são gravadas neste documento.</small>
</section>;

const TvCamaraModuleConfigModal = ({ value, onChange, onSaveSystemControl, onClose, uploading, onUploadPageImage }) => {
    const [credentialStatus, setCredentialStatus] = useState(null);
    const [credentials, setCredentials] = useState({ apiKey: '', clientId: '', clientSecret: '' });
    const [credentialsLoading, setCredentialsLoading] = useState(true);
    const [credentialsSaving, setCredentialsSaving] = useState(false);
    const [credentialsFeedback, setCredentialsFeedback] = useState('');
    const youtube = value.youtube || {};
    const patchSurface = (surface, enabled) => onChange({ ...value, [surface]: enabled });
    const patchYoutube = next => onChange({ ...value, youtube: { ...youtube, ...next } });
    useEffect(() => {
        let active = true;
        callFirebaseFunction('getTvCamaraSettingsStatus')
            .then(result => { if (active) setCredentialStatus(result.data?.credentialStatus || {}); })
            .catch(error => { if (active) setCredentialsFeedback(error.message || 'Não foi possível consultar o estado das credenciais.'); })
            .finally(() => { if (active) setCredentialsLoading(false); });
        return () => { active = false; };
    }, []);
    const saveCredentials = async () => {
        setCredentialsFeedback('');
        if (!youtube.channelId || !youtube.playlistId) {
            setCredentialsFeedback('Informe e salve o ID do canal e da playlist antes das credenciais.');
            return;
        }
        if (!credentials.apiKey && !credentials.clientId && !credentials.clientSecret) {
            setCredentialsFeedback('Informe pelo menos uma credencial para atualizar.');
            return;
        }
        setCredentialsSaving(true);
        try {
            const saved = await onSaveSystemControl();
            if (!saved) throw new Error('Não foi possível salvar o canal e a playlist. Corrija o erro do Controle do Sistema e tente novamente.');
            const result = await callFirebaseFunction('saveTvCamaraSettings', {
                channelId: youtube.channelId,
                playlistId: youtube.playlistId,
                ...credentials,
            });
            setCredentialStatus(result.data?.credentialStatus || credentialStatus);
            setCredentials({ apiKey: '', clientId: '', clientSecret: '' });
            setCredentialsFeedback('Credenciais salvas com segurança no Secret Manager.');
        } catch (error) {
            setCredentialsFeedback(error.message || 'Não foi possível salvar as credenciais.');
        } finally {
            setCredentialsSaving(false);
        }
    };
    return createPortal(<div className="modal-overlay system-module-config-overlay" role="dialog" aria-modal="true" onMouseDown={onClose}>
        <section className="modal-content system-module-config-modal" onMouseDown={event => event.stopPropagation()}>
            <div className="modal-header"><div><h2>Configurações · TV Câmara</h2><p>TV Câmara, vídeos e integração com YouTube.</p></div><button type="button" className="modal-close-btn" aria-label="Fechar" onClick={onClose}>×</button></div>
            <div className="system-module-config-form">
                <TvCamaraYoutubeSettings value={youtube} onChange={patchYoutube} />
                <section>
                    <h3><LiaKeySolid /> Credenciais do YouTube</h3>
                    <p>Os segredos são gravados no Secret Manager pelas Cloud Functions e nunca ficam expostos no Firestore. Deixe um campo vazio para manter a credencial existente.</p>
                    <div className="system-fields-grid">
                        <label className="system-field"><span>API key do YouTube Data API v3 · {credentialsLoading ? 'consultando...' : credentialStatus?.apiKeyConfigured ? 'configurada' : 'não configurada'}</span><input type="password" autoComplete="new-password" value={credentials.apiKey} onChange={event => setCredentials(previous => ({ ...previous, apiKey: event.target.value }))} placeholder="AIza..." /></label>
                        <label className="system-field"><span>OAuth Client ID · {credentialsLoading ? 'consultando...' : credentialStatus?.clientIdConfigured ? 'configurado' : 'não configurado'}</span><input type="password" autoComplete="new-password" value={credentials.clientId} onChange={event => setCredentials(previous => ({ ...previous, clientId: event.target.value }))} placeholder="Identificador .apps.googleusercontent.com" /></label>
                        <label className="system-field"><span>OAuth Client Secret · {credentialsLoading ? 'consultando...' : credentialStatus?.clientSecretConfigured ? 'configurado' : 'não configurado'}</span><input type="password" autoComplete="new-password" value={credentials.clientSecret} onChange={event => setCredentials(previous => ({ ...previous, clientSecret: event.target.value }))} placeholder="Client Secret do Google Cloud" /></label>
                    </div>
                    <button type="button" className="btn-primary" onClick={saveCredentials} disabled={credentialsSaving || credentialsLoading}>{credentialsSaving ? 'Salvando credenciais...' : 'Salvar credenciais com segurança'}</button>
                    {credentialsFeedback && <p className="system-security-note" role="status">{credentialsFeedback}</p>}
                    <small>Depois de salvar o Client ID e o Client Secret, conclua a autorização OAuth na aba Transcrição de vídeos da página Admin TV Câmara.</small>
                </section>
                <section>
                    <h3>Disponibilidade do módulo</h3>
                    {['admin', 'portal', 'app', 'adminApp'].map(surface => <Switch key={surface} label={surface === 'admin' ? 'Painel administrativo' : surface === 'adminApp' ? 'Admin aplicativo' : surface === 'portal' ? 'Portal do cidadão' : 'Aplicativo'} checked={value[surface] !== false} onChange={enabled => patchSurface(surface, enabled)} />)}
                </section>
            </div>
            <PageCustomizationEditor module={SYSTEM_MODULES.find(item => item.id === 'tvCamara')} value={value.pageCustomization || {}} uploading={uploading} onUpload={onUploadPageImage} onChange={pageCustomization => onChange({ ...value, pageCustomization })} />
            <div className="form-actions"><button type="button" className="btn-primary" onClick={onClose}>Concluir</button></div>
        </section>
    </div>, document.body);
};

const ModuleConfigModal = ({ module, settings, councilors, onChange, onClose, uploading, onUploadPageImage }) => {
    const [types, setTypes] = useState('');
    const [memberId, setMemberId] = useState('');
    const [boardRole, setBoardRole] = useState('Presidente');
    const [permissions, setPermissions] = useState([]);
    const legislative = settings.legislative || {};
    const isLegislative = module?.id === 'legislativo';
    const isEmail = module?.id === 'email';
    const isTvCamara = module?.id === 'tvCamara';
    const youtube = settings.modules?.tvCamara?.youtube || {};
    const email = settings.email || {};
    useEffect(() => { setTypes((legislative.propositionTypes || []).join('\n')); }, [legislative.propositionTypes]);
    if (!module) return null;
    const patchModule = (surface, value) => onChange('modules', { ...(settings.modules[module.id] || {}), [surface]: value });
    const patchLegislative = value => onChange('legislative', { ...legislative, ...value });
    const permissionOptions = [['legislative.secretariat', 'Protocolar e tramitar'], ['legislative.minutes', 'Cadastrar atas'], ['legislative.presidency', 'Despachos e plenário'], ['legislative.commissionPresident', 'Presidir comissão e designar relator'], ['legislative.rapporteur', 'Emitir parecer de relatoria'], ['legislative.legalOpinion', 'Emitir parecer jurídico']];
    const addBoardAssignment = () => { if (!memberId) return; const person = councilors.find(item => item.id === memberId); const boardAssignments = [...(legislative.boardAssignments || []).filter(item => item.userId !== memberId && item.role !== boardRole), { userId: memberId, name: person?.name || person?.nome || person?.email || 'Vereador(a)', role: boardRole, permissions }]; patchLegislative({ boardAssignments }); setMemberId(''); setPermissions([]); };
    return createPortal(<div className="modal-overlay system-module-config-overlay" role="dialog" aria-modal="true" onMouseDown={onClose}><section className="modal-content system-module-config-modal" onMouseDown={event => event.stopPropagation()}><div className="modal-header"><div><h2>Configurações · {module.name}</h2><p>{module.description}</p></div><button type="button" className="modal-close-btn" aria-label="Fechar" onClick={onClose}>×</button></div>{isEmail ? <div className="system-module-config-form"><section><h3>Contas e domínio institucional</h3><p>Somente administradores podem editar estas configurações. Segredos SMTP devem ser armazenados nas Cloud Functions.</p><div className="system-fields-grid"><label className="system-field"><span>Provedor</span><select value={email.provider || 'cloudflare'} onChange={event => onChange('email', { ...email, provider: event.target.value })}><option value="cloudflare">Cloudflare Email Routing</option><option value="smtp">SMTP externo</option><option value="resend">Resend</option></select></label><label className="system-field"><span>Domínio</span><input value={email.domain || ''} onChange={event => onChange('email', { ...email, domain: event.target.value })} placeholder="camara.gov.br" /></label><label className="system-field"><span>Servidor SMTP</span><input value={email.smtpHost || ''} onChange={event => onChange('email', { ...email, smtpHost: event.target.value })} placeholder="smtp.provedor.com" /></label><label className="system-field"><span>Porta SMTP</span><input value={email.smtpPort || ''} onChange={event => onChange('email', { ...email, smtpPort: event.target.value })} placeholder="587" /></label><label className="system-field"><span>Remetente padrão</span><input type="email" value={email.senderEmail || ''} onChange={event => onChange('email', { ...email, senderEmail: event.target.value })} placeholder="atendimento@camara.gov.br" /></label><label className="system-field"><span>Endereço de roteamento</span><input type="email" value={email.routingAddress || ''} onChange={event => onChange('email', { ...email, routingAddress: event.target.value })} /></label></div><label className="system-email-verify"><input type="checkbox" checked={Boolean(email.dnsVerified)} onChange={event => onChange('email', { ...email, dnsVerified: event.target.checked })} /> DNS, SPF, DKIM e MX verificados</label></section></div> : isLegislative ? <div className="system-module-config-form"><section><h3>Regras da Câmara</h3><label className="system-field"><span>Tipos de proposição</span><textarea rows="6" value={types} onChange={event => { const value = event.target.value; setTypes(value); patchLegislative({ propositionTypes: value.split('\n').map(item => item.trim()).filter(Boolean) }); }} /><small>Informe um tipo por linha.</small></label><div className="system-fields-grid"><label className="system-field"><span>Quóruns</span><input value={(legislative.quorums || []).join(', ')} onChange={event => patchLegislative({ quorums: event.target.value.split(',').map(item => item.trim()).filter(Boolean) })} /></label><label className="system-field"><span>Modalidades de votação</span><input value={(legislative.votingTypes || []).join(', ')} onChange={event => patchLegislative({ votingTypes: event.target.value.split(',').map(item => item.trim()).filter(Boolean) })} /></label></div></section><section><h3>Mesa diretora e acessos</h3><div className="system-fields-grid"><label className="system-field"><span>Vereador</span><select value={memberId} onChange={event => setMemberId(event.target.value)}><option value="">Selecione</option>{councilors.map(item => <option key={item.id} value={item.id}>{item.name || item.nome || item.email}</option>)}</select></label><label className="system-field"><span>Função</span><select value={boardRole} onChange={event => setBoardRole(event.target.value)}>{['Presidente', 'Vice-presidente', '1º Secretário', '2º Secretário', 'Secretária Legislativa', 'Membro da Mesa'].map(value => <option key={value}>{value}</option>)}</select></label></div><div className="legislative-permission-checks">{permissionOptions.map(([value, label]) => <label key={value}><input type="checkbox" checked={permissions.includes(value)} onChange={event => setPermissions(event.target.checked ? [...permissions, value] : permissions.filter(item => item !== value))} /> {label}</label>)}</div><button type="button" className="btn-secondary" onClick={addBoardAssignment}>Adicionar função</button><div className="cabinet-list">{(legislative.boardAssignments || []).map(item => <article className="cabinet-event-row" key={`${item.userId}-${item.role}`}><div><strong>{item.name}</strong><p>{item.role}</p><small>{(item.permissions || []).map(value => permissionOptions.find(option => option[0] === value)?.[1] || value).join(' · ') || 'Permissões próprias da função'}</small></div><button type="button" className="btn-secondary" onClick={() => patchLegislative({ boardAssignments: (legislative.boardAssignments || []).filter(entry => !(entry.userId === item.userId && entry.role === item.role)) })}>Remover</button></article>)}{!(legislative.boardAssignments || []).length && <p>Nenhuma função definida.</p>}</div></section></div> : isTvCamara ? <div className="system-module-config-form"><TvCamaraYoutubeSettings value={youtube} onChange={value => onChange('youtube', value)} /></div> : <div className="system-module-config-form"><p>Defina em quais superfícies este módulo ficará disponível. Parâmetros específicos adicionais serão exibidos aqui conforme cada módulo os utilizar.</p>{['admin', 'portal', 'app', 'adminApp'].map(surface => <Switch key={surface} label={surface === 'admin' ? 'Painel administrativo' : surface === 'adminApp' ? 'Admin aplicativo' : surface === 'portal' ? 'Portal do cidadão' : 'Aplicativo'} disabled={['app', 'adminApp'].includes(surface) && !module.app} checked={['app', 'adminApp'].includes(surface) && !module.app ? false : settings.modules[module.id]?.[surface] !== false} onChange={value => patchModule(surface, value)} />)}</div>}<PageCustomizationEditor module={module} value={settings.modules?.[module.id]?.pageCustomization || {}} uploading={uploading} onUpload={onUploadPageImage} onChange={pageCustomization => onChange('modules', { ...(settings.modules[module.id] || {}), pageCustomization })} /><div className="form-actions"><button type="button" className="btn-primary" onClick={onClose}>Concluir</button></div></section></div>, document.body);
};

const PopupManager = ({ popups = [], modules = [], uploading, onUpload, onChange }) => {
    const patch = (id, next) => onChange(popups.map(item => item.id === id ? { ...item, ...next } : item));
    const addPopup = () => onChange([{ id: `popup-${Date.now()}`, title: 'Novo aviso', active: true, frequency: 'once', targetModuleId: 'all', message: '' }, ...popups]);
    const removePopup = id => onChange(popups.filter(item => item.id !== id));
    const toLocalDateTime = value => {
        if (!value) return '';
        const date = value?.toDate ? value.toDate() : new Date(value);
        if (Number.isNaN(date.getTime())) return '';
        return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    };
    const updateDate = (id, field, value) => patch(id, { [field]: value ? new Date(value).toISOString() : '' });
    return <SettingsCard title="Pop-ups programados" description="Crie avisos para o portal, com período de exibição, página de destino e regra de recorrência.">
        <div className="system-popup-editor-actions"><button type="button" className="btn-primary" onClick={addPopup}>Criar pop-up</button></div>
        {!popups.length && <p className="system-security-note">Nenhum pop-up criado. Os avisos ativos serão mostrados conforme o período e a frequência definidos.</p>}
        <div className="system-popup-editor-list">{popups.map((item, index) => <article className="system-popup-editor-card" key={item.id}>
            <header><div><strong>{item.title || `Pop-up ${index + 1}`}</strong><small>{item.active === false ? 'Rascunho / inativo' : 'Ativo'} · {item.frequency === 'always' ? 'Sempre' : item.frequency === 'first_access' ? 'Primeiro acesso' : 'Uma vez por visitante'}</small></div><button type="button" className="btn-secondary system-popup-remove" onClick={() => removePopup(item.id)}>Excluir</button></header>
            <div className="system-page-popup-form">
                <div className="system-fields-grid">
                    <Field label="Título" value={item.title || ''} onChange={value => patch(item.id, { title: value })} />
                    <Field label="Texto pequeno acima do título" value={item.eyebrow || ''} onChange={value => patch(item.id, { eyebrow: value })} />
                    <label className="system-field"><span>Mensagem</span><textarea rows="4" value={item.message || ''} onChange={event => patch(item.id, { message: event.target.value })} /></label>
                    <label className="system-field"><span>Mostrar em</span><select value={item.targetModuleId || 'all'} onChange={event => patch(item.id, { targetModuleId: event.target.value })}><option value="all">Todas as páginas do portal</option>{modules.filter(module => (module.userPaths || []).length > 0).map(module => <option value={module.id} key={module.id}>{module.name}</option>)}</select></label>
                    <label className="system-field"><span>Frequência</span><select value={item.frequency || 'once'} onChange={event => patch(item.id, { frequency: event.target.value })}><option value="once">Uma vez por visitante</option><option value="always">Sempre ao acessar a página</option><option value="first_access">Uma vez no primeiro acesso a esta página</option></select></label>
                    <label className="system-field"><span>Data e hora de início</span><input type="datetime-local" value={toLocalDateTime(item.startAt)} onChange={event => updateDate(item.id, 'startAt', event.target.value)} /></label>
                    <label className="system-field"><span>Data e hora de encerramento</span><input type="datetime-local" value={toLocalDateTime(item.endAt)} onChange={event => updateDate(item.id, 'endAt', event.target.value)} /></label>
                    <Field label="Texto do botão" value={item.buttonLabel || ''} onChange={value => patch(item.id, { buttonLabel: value })} />
                    <Field label="Destino do botão (rota ou URL)" value={item.buttonUrl || ''} onChange={value => patch(item.id, { buttonUrl: value })} placeholder="/balcao ou https://..." />
                    <Field label="Texto para fechar" value={item.dismissLabel || ''} onChange={value => patch(item.id, { dismissLabel: value })} placeholder="Entendi" />
                </div>
                <label className="system-upload-button"><LiaUploadSolid />{uploading === `popup-${item.id}` ? 'Enviando...' : item.imageUrl ? 'Substituir imagem' : 'Adicionar imagem'}<input type="file" accept="image/png,image/jpeg,image/webp" disabled={Boolean(uploading)} onChange={async event => { const url = await onUpload(event.target.files?.[0], item.id); if (url) patch(item.id, { imageUrl: url }); event.target.value = ''; }} /></label>
                {item.imageUrl && <><img className="system-popup-image-preview" src={item.imageUrl} alt={item.imageAlt || 'Prévia do pop-up'} /><button type="button" className="btn-secondary system-popup-remove system-popup-image-remove" onClick={() => patch(item.id, { imageUrl: '', imageAlt: '' })}>Remover imagem</button></>}
                {item.imageUrl && <Field label="Descrição acessível da imagem" value={item.imageAlt || ''} onChange={value => patch(item.id, { imageAlt: value })} />}
                <Switch checked={item.active !== false} onChange={value => patch(item.id, { active: value })} label="Publicar este pop-up" />
            </div>
        </article>)}</div>
    </SettingsCard>;
};

const NotificationEditor = ({ templates = {}, onChange }) => { const [selected, setSelected] = useState(Object.keys(templates)[0] || 'welcome'); const item = templates[selected]; if (!item) return null; const patch = value => onChange({ ...templates, [selected]: { ...item, ...value } }); return <SettingsCard title="Notificações e e-mails" description={<>Edite os textos usados pelo aplicativo e pelos e-mails transacionais. Use variáveis como {'{{nome}}'} e {'{{protocolo}}'}.</>}><div className="notification-template-tabs">{Object.entries(templates).map(([key, value]) => <button key={key} className={selected === key ? 'active' : ''} onClick={() => setSelected(key)}>{value.label || key}</button>)}</div><div className="notification-editor-toolbar"><label className="system-field"><span>Assunto do e-mail</span><input value={item.subject || ''} onChange={event => patch({ subject: event.target.value })} /></label><Switch checked={item.enabled !== false} onChange={value => patch({ enabled: value })} label="Modelo ativo" /></div><div className="notification-channels"><strong>Canais de envio</strong><Switch checked={item.channels?.push !== false} onChange={value => patch({ channels: { ...item.channels, push: value } })} label="Notificação no aplicativo" /><Switch checked={Boolean(item.channels?.email)} onChange={value => patch({ channels: { ...item.channels, email: value } })} label="E-mail" /></div><ReactQuill theme="snow" value={item.body || ''} onChange={value => patch({ body: value })} modules={{ toolbar: [[{ header: [1, 2, false] }], ['bold', 'italic', 'underline', 'link'], [{ list: 'ordered' }, { list: 'bullet' }], ['clean']] }} /><div className="notification-token-help"><strong>Variáveis disponíveis</strong><span>{'{{nome}} · {{protocolo}} · {{data}} · {{horario}} · {{senha}} · {{guiche}}'}</span></div></SettingsCard>; };

export default SystemControl;
