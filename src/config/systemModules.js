export const INITIAL_SYSTEM_ROOT_EMAILS = ['leo@gmail.com'];

export const normalizeRootEmails = emails => [...new Set((Array.isArray(emails) ? emails : [])
    .map(email => String(email || '').trim().toLowerCase())
    .filter(email => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))];

export const isSystemRootEmail = (settings, email) => {
    const configured = normalizeRootEmails(settings?.security?.rootEmails);
    const roots = configured.length ? configured : INITIAL_SYSTEM_ROOT_EMAILS;
    return roots.includes(String(email || '').trim().toLowerCase());
};

export const SYSTEM_MODULES = [
    { id: 'protocolo', name: 'Protocolo e Processos', description: 'Protocolos, processos administrativos, tramitação, documentos e acompanhamento.', adminPaths: ['/admin/protocolo', '/admin-protocolo'], userPaths: ['/protocolo'], app: true },
    { id: 'contratos', name: 'Fiscalização de Contratos', description: 'Execução contratual, fiscalização, medições, ocorrências, obrigações e alertas.', adminPaths: ['/admin/contratos'], userPaths: ['/operacoes/contratos'], app: true, enabledByDefault: false },
    { id: 'ged', name: 'Gestão Eletrônica de Documentos (GED)', description: 'Arquivo digital institucional para documentos contábeis, legislativos, administrativos e de gestão.', adminPaths: ['/admin/ged'], userPaths: [], app: false, enabledByDefault: false },
    { id: 'fornecedores', name: 'Portal de empresas contratadas', description: 'Relacionamento com empresas, notas fiscais, certidões, relatórios, ordens de serviço e empenhos.', adminPaths: ['/admin/contratos'], userPaths: ['/fornecedor'], app: false, enabledByDefault: false },
    { id: 'almoxarifado', name: 'Almoxarifado', description: 'Produtos, depósitos, entradas, requisições e movimentações de estoque.', adminPaths: ['/admin/almoxarifado'], userPaths: ['/operacoes/almoxarifado'], app: true, enabledByDefault: false },
    { id: 'patrimonio', name: 'Patrimônio', description: 'Bens, movimentações, responsabilidade, identificação e inventários patrimoniais.', adminPaths: ['/admin/patrimonio'], userPaths: ['/operacoes/patrimonio'], app: true, enabledByDefault: false },
    { id: 'manutencao', name: 'Manutenção Patrimonial', description: 'Chamados, ordens de serviço e manutenção preventiva e corretiva.', adminPaths: ['/admin/manutencao'], userPaths: ['/operacoes/manutencao'], app: true, enabledByDefault: false },
    { id: 'frotas', name: 'Gestão de Frotas', description: 'Veículos, motoristas, abastecimentos, documentos, manutenção e custos.', adminPaths: ['/admin/frotas'], userPaths: ['/operacoes/frotas'], app: true, enabledByDefault: false },
    { id: 'relatorios', name: 'Controle Interno e Compliance', description: 'Checklists, riscos, auditoria, providências e relatórios administrativos.', adminPaths: ['/admin-relatorios'], userPaths: [], app: false, enabledByDefault: false },
    { id: 'esic', name: 'e-SIC', description: 'Pedidos de acesso à informação, respostas e recursos.', adminPaths: ['/admin-esic'], userPaths: ['/esic'], app: true },
    { id: 'agendaVereadores', name: 'Gabinete Vereador', description: 'Agenda, demandas, visitantes, equipe, tarefas, eventos e relatórios dos gabinetes.', adminPaths: ['/admin-agenda-vereadores'], userPaths: ['/vereadores'], app: true },
    { id: 'legislativo', name: 'Gestão legislativa', description: 'Matérias, tramitação, pautas, sessões, comissões e documentos acessórios.', adminPaths: ['/admin-legislativo'], userPaths: [], app: true },
    { id: 'juridico', name: 'Atendimento Jurídico', description: 'Orientações e solicitações jurídicas.', adminPaths: ['/admin-juridico'], userPaths: ['/juridico'], app: true },
    { id: 'balcao', name: 'Balcão do Cidadão', description: 'Solicitações, agenda e atendimento nos guichês.', adminPaths: ['/admin-balcao'], userPaths: ['/balcao'], app: true },
    { id: 'microempreendedor', name: 'Microempreendedor', description: 'Assessoria e solicitações para empreendedores.', adminPaths: ['/admin-microempreendedor'], userPaths: ['/microempreendedor'], app: true },
    { id: 'recepcao', name: 'Recepção', description: 'Cadastro presencial, confirmação e encaminhamento.', adminPaths: ['/recepcao'], userPaths: [], app: true },
    { id: 'mensagens', name: 'Mensagens', description: 'Comunicação entre cidadãos e equipes.', adminPaths: ['/admin-mensagens'], userPaths: ['/mensagens'], app: true },
    { id: 'email', name: 'E-mail institucional', description: 'Contas, caixa de entrada, envio, recebimento, spam e lixeira do domínio institucional.', adminPaths: ['/admin-mail'], userPaths: [], app: false, enabledByDefault: false },
    { id: 'whatsapp', name: 'Chatbot WhatsApp', description: 'Mensagens automáticas, fluxos de atendimento e conversas recebidas pelo WhatsApp.', adminPaths: ['/admin-whatsapp'], userPaths: [], app: false, enabledByDefault: false },
    { id: 'noticias', name: 'Notícias', description: 'Publicação de notícias no portal e aplicativo.', adminPaths: ['/admin-noticias'], userPaths: ['/noticias'], app: true },
    { id: 'tvCamara', name: 'TV Câmara', description: 'Vídeos, transmissões e integração com YouTube.', adminPaths: ['/admin-tv-camara'], userPaths: ['/tv-camara'], app: true },
    { id: 'radioWeb', name: 'Rádio Web', description: 'Programação, transmissão ao vivo e player da Rádio da Câmara.', adminPaths: ['/admin-radio'], userPaths: ['/radio'], app: false, enabledByDefault: false },
    { id: 'avaliacoes', name: 'Avaliações', description: 'Avaliação dos atendimentos realizados.', adminPaths: ['/admin-avaliacoes'], userPaths: ['/avaliar-atendimento'], app: true },
    { id: 'ouvidoria', name: 'Ouvidoria', description: 'Manifestações e acompanhamento da Ouvidoria.', adminPaths: ['/admin-ouvidoria'], userPaths: ['/ouvidoria'], app: true },
    { id: 'procuradoria', name: 'Procuradoria da Mulher', description: 'Solicitações, acolhimento e botão de pânico.', adminPaths: ['/admin-procuradoria'], userPaths: ['/procuradoria'], app: true },
    { id: 'vereadores', name: 'Vereadores', description: 'Cadastro e apresentação dos parlamentares.', adminPaths: ['/admin-vereadores'], userPaths: [], app: true },
    { id: 'piel', name: 'PIEL', description: 'Programa de integração do Legislativo.', adminPaths: ['/admin-piel'], userPaths: ['/piel'], app: true },
    { id: 'escolaParlamento', name: 'Escola do Parlamento', description: 'Cursos, aulas, materiais e notícias de formação legislativa.', adminPaths: ['/admin-escola-parlamento'], userPaths: ['/escola-parlamento'], app: true },
    { id: 'procon', name: 'PROCON', description: 'Atendimentos, fila, consumidores e fornecedores.', adminPaths: ['/admin-procon'], userPaths: ['/procon'], app: true },
    { id: 'usuarios', name: 'Gestão de usuários', description: 'Perfis, papéis e permissões administrativas.', adminPaths: ['/admin-users'], userPaths: [], app: false },
    { id: 'notificacoes', name: 'Notificações', description: 'Histórico e entrega de notificações.', adminPaths: ['/admin-notifications'], userPaths: [], app: true },
];

export const ADMINISTRATIVE_MODULE_IDS = ['contratos', 'ged', 'almoxarifado', 'patrimonio', 'manutencao', 'frotas', 'recepcao'];

export const APP_HOME_MODULE_IDS = ['protocolo', 'balcao', 'ouvidoria', 'esic', 'procuradoria', 'procon', 'microempreendedor', 'escolaParlamento', 'tvCamara', 'noticias', 'vereadores', 'piel', 'mensagens', 'avaliacoes'];
export const DEFAULT_APP_HOME_MODULES = ['protocolo', 'balcao', 'ouvidoria', 'procuradoria', 'tvCamara'];
export const APP_HOME_SHORTCUT_OPTIONS = [
    { id: 'novaSolicitacao', name: 'Criar solicitação', screen: 'BalcaoCidadao', moduleId: 'balcao' },
    { id: 'minhasSolicitacoes', name: 'Minhas solicitações', screen: 'MeusAtendimentos' },
    { id: 'mensagens', name: 'Mensagens', screen: 'Mensagens', moduleId: 'mensagens' },
    { id: 'tvCamara', name: 'TV Câmara', screen: 'TvCamara', moduleId: 'tvCamara' },
    { id: 'noticias', name: 'Notícias', screen: 'Noticias', moduleId: 'noticias' },
];
export const DEFAULT_APP_HOME_SHORTCUTS = ['novaSolicitacao', 'minhasSolicitacoes', 'mensagens', 'tvCamara'];
// A barra inferior mantém Início e Perfil fixos. Estes são os três slots
// intermediários que a Câmara pode escolher no controle de módulos.
export const APP_BOTTOM_BAR_OPTIONS = [
    { id: 'servicos', name: 'Serviços', path: '/dashboard', staticPage: true },
    { id: 'licitacoes', name: 'Licitações', path: '/legislativo-publico', staticPage: true },
    ...['balcao', 'legislativo', 'protocolo', 'ouvidoria', 'esic', 'procuradoria', 'procon', 'microempreendedor', 'escolaParlamento', 'tvCamara', 'noticias', 'vereadores', 'piel', 'mensagens', 'avaliacoes'].map(id => ({
        id,
        name: SYSTEM_MODULES.find(module => module.id === id)?.name || id,
        moduleId: id,
    })),
];
export const APP_BOTTOM_BAR_MODULE_IDS = APP_BOTTOM_BAR_OPTIONS.map(option => option.id);
export const DEFAULT_APP_BOTTOM_BAR_MODULES = ['servicos', 'licitacoes', 'mensagens'];
export const DEFAULT_PNCP_ORG_CNPJ = '35076017000107';
export const buildProcurementApiUrl = (config = {}) => String(config.url || '').replaceAll('{cnpj}', String(config.organizationCnpj || '').replace(/\D/g, ''));

// Destinos administrativos usados pelo aplicativo. A Home e a BottomBar
// continuam sendo configuráveis; somente o destino muda conforme o perfil.
export const DEFAULT_MOBILE_ROLE_ROUTES = {
    Admin: { balcao: 'AdminBalcao', ouvidoria: 'AdminOuvidoria', procuradoria: 'AdminProcuradoria', mensagens: 'AdminMensagens', noticias: 'AdminNoticias', avaliacoes: 'AdminAvaliacoes', vereadores: 'AdminVereadores', agendaVereadores: 'AdminGabinete', legislativo: 'AdminLegislativo', esic: 'AdminEsic', protocolo: 'AdminProtocolo', microempreendedor: 'AdminMicroempreendedor', juridico: 'AdminJuridico', piel: 'AdminPiel', escolaParlamento: 'AdminEscolaParlamento', procon: 'AdminProcon' },
    Administrador: { balcao: 'AdminBalcao', ouvidoria: 'AdminOuvidoria', procuradoria: 'AdminProcuradoria', mensagens: 'AdminMensagens', noticias: 'AdminNoticias', avaliacoes: 'AdminAvaliacoes', vereadores: 'AdminVereadores', agendaVereadores: 'AdminGabinete', legislativo: 'AdminLegislativo', esic: 'AdminEsic', protocolo: 'AdminProtocolo', microempreendedor: 'AdminMicroempreendedor', juridico: 'AdminJuridico', piel: 'AdminPiel', escolaParlamento: 'AdminEscolaParlamento', procon: 'AdminProcon' },
    Balcão: { balcao: 'AdminBalcao', mensagens: 'AdminMensagens', avaliacoes: 'AdminAvaliacoes' },
    Ouvidoria: { ouvidoria: 'AdminOuvidoria', mensagens: 'AdminMensagens', esic: 'AdminEsic' },
    Procuradoria: { procuradoria: 'AdminProcuradoria', mensagens: 'AdminMensagens' },
    Vereador: { vereadores: 'AdminVereadores', agendaVereadores: 'AdminGabinete', legislativo: 'AdminLegislativo' },
    Assessor: { agendaVereadores: 'AdminGabinete', legislativo: 'AdminLegislativo' },
    Protocolo: { protocolo: 'AdminProtocolo', mensagens: 'AdminMensagens' },
    'Secretaria Legislativa': { legislativo: 'AdminLegislativo', protocolo: 'AdminProtocolo', mensagens: 'AdminMensagens' },
    Microempreendedor: { microempreendedor: 'AdminMicroempreendedor', mensagens: 'AdminMensagens' },
    Procon: { procon: 'AdminProcon', mensagens: 'AdminMensagens' },
    WhatsApp: { whatsapp: 'AdminWhatsApp' },
    Juridico: { juridico: 'AdminJuridico', mensagens: 'AdminMensagens' },
    'Escola do Parlamento': { escolaParlamento: 'AdminEscolaParlamento', mensagens: 'AdminMensagens' },
};

export const buildDefaultModuleSettings = () => Object.fromEntries(
    SYSTEM_MODULES.map(module => [module.id, { admin: module.enabledByDefault !== false, portal: module.enabledByDefault !== false, app: module.app && module.enabledByDefault !== false, adminApp: module.app && module.enabledByDefault !== false }]),
);

export const DEFAULT_CMS_SETTINGS = {
    popups: [],
    appHomeModules: DEFAULT_APP_HOME_MODULES,
    appHomeShortcuts: DEFAULT_APP_HOME_SHORTCUTS,
    appBottomBarModules: DEFAULT_APP_BOTTOM_BAR_MODULES,
    security: { rootEmails: INITIAL_SYSTEM_ROOT_EMAILS, roleRoutes: DEFAULT_MOBILE_ROLE_ROUTES },
    tenant: { name: 'Câmara Municipal de Paraipaba', shortName: 'Câmara de Paraipaba', slug: 'paraipaba', city: 'Paraipaba', state: 'CE', portalTitle: 'Portal de Serviços', address: 'Av. Domingos Barroso, 350 - Monte Alverne', postalCode: '62685-000', phone: '', email: '', website: '' },
    design: { primaryColor: '#025AA1', secondaryColor: '#0284C7', buttonColor: '#025AA1', buttonTextColor: '#FFFFFF', accentColor: '#F59E0B', backgroundColor: '#F3F8FE', textColor: '#64748B', strongTextColor: '#10233F', mutedTextColor: '#64748B', darkBackgroundColor: '#071827', darkSurfaceColor: '#133450', darkRaisedSurfaceColor: '#143957', darkTextColor: '#E8F2FB', darkStrongTextColor: '#F4F9FD', darkMutedTextColor: '#B9CEE0', darkBorderColor: '#315D7D', darkInputBackgroundColor: '#102F49', darkPrimaryColor: '#42A9D5', darkButtonColor: '#42A9D5', darkButtonTextColor: '#FFFFFF', darkAccentColor: '#FBBF24', borderRadius: 14, fontFamily: 'Inter, system-ui, sans-serif' },
    home: {
        appPopupEnabled: true,
        appPopupTitle: 'Baixe nosso App!',
        appPopupDescription: 'Acesse os serviços da Câmara Municipal direto do seu celular com muito mais praticidade.',
        loginLabel: 'Entrar',
        signupLabel: 'Cadastrar',
        heroEyebrow: 'Portal oficial de serviços digitais',
        heroTitle: '{{nome}} mais próxima de você.',
        heroDescription: 'Acesse atendimentos, acompanhe solicitações, assista à TV Câmara e receba informações oficiais em uma experiência moderna, simples e segura.',
        primaryActionLabel: 'Criar acesso',
        primaryActionPath: '/cadastro',
        secondaryActionLabel: 'Entrar no portal',
        secondaryActionPath: '/login',
        panelTitle: 'Portal de Serviços',
        panelSubtitle: 'Atendimento integrado',
        trustServicesLabel: 'Serviços públicos online',
        trustAppLabel: 'App oficial disponível',
        servicesEyebrow: 'Resolva online',
        servicesTitle: 'Serviços essenciais com poucos cliques',
        servicesDescription: 'Uma central digital para iniciar atendimentos, acompanhar retornos e manter contato com a Câmara.',
        balanceEyebrow: 'Balcão do Cidadão',
        balanceTitle: 'Balanço mensal dos atendimentos',
        balanceDescription: 'Acompanhe o movimento do Balcão do Cidadão no mês atual, com dados consolidados das solicitações digitais.',
        balancePeriodLabel: 'Mês atual',
        balanceTotalLabel: 'Solicitações registradas',
        balanceWaitingLabel: 'Aguardando',
        balanceWaitingDetail: 'em atendimento',
        balanceScheduledLabel: 'Agendados',
        balanceScheduledDetail: 'com data marcada',
        balanceCompletedLabel: 'Concluídos',
        balanceCompletedDetail: 'finalizados no mês',
        tvEyebrow: 'TV Câmara',
        tvTitle: 'Acompanhe sessões, pronunciamentos e conteúdos oficiais',
        tvDescription: 'A TV Câmara fica integrada ao portal para aproximar o cidadão das discussões, notícias e transmissões do legislativo.',
        tvButtonLabel: 'Ver TV Câmara',
        tvYoutubeLabel: 'Abrir no YouTube',
        tvLoadingLabel: 'Carregando TV Câmara...',
        tvEmptyLabel: 'Nenhum vídeo encontrado.',
        tvLatestLabel: 'Último vídeo',
        footerDescription: '{{nome}} mais próxima do cidadão, com atendimento digital e informação oficial.',
        footerContactTitle: 'Contato',
        footerServicesTitle: 'Nossos Serviços',
        footerAppEyebrow: 'App oficial',
        footerAppTitle: 'Leve os serviços no celular',
        footerAppDescription: 'Baixe o aplicativo da Câmara e acompanhe suas solicitações com mais praticidade.',
        footerDownloadLabel: 'Baixar aplicativo',
        footerAppleLabel: 'Baixar na App Store',
        footerGoogleLabel: 'Disponível no Google Play',
        footerCopyright: 'Todos os direitos reservados.',
        showStats: true,
        showServices: true,
        showBalance: true,
        showTv: true,
        showNews: true,
        showCouncilors: true,
        stats: [
            { value: '24h', label: 'Portal disponível para iniciar solicitações' },
            { value: '4', label: 'Canais digitais em um só lugar' },
            { value: '100%', label: 'Foco em transparência e acompanhamento' },
        ],
        services: [
            { id: 'balcao', moduleId: 'balcao', enabled: true, title: 'Balcão do Cidadão', tag: 'Atendimento digital', description: 'Solicite documentos e agende atendimentos de forma rápida.', path: '/login' },
            { id: 'piel', moduleId: 'piel', enabled: true, title: 'Ponto de Inclusão Eleitoral (PIEL)', tag: 'Cidadania', description: 'Consulte informativos sobre seu título de eleitor, local de votação e mais.', path: '/piel' },
            { id: 'ouvidoria', moduleId: 'ouvidoria', enabled: true, title: 'Ouvidoria', tag: 'Comunicação direta', description: 'Envie suas sugestões, reclamações, elogios ou críticas.', path: '/ouvidoria-publica' },
            { id: 'radioWeb', moduleId: 'radioWeb', enabled: true, title: 'Rádio Câmara', tag: 'Ao vivo e programação', description: 'Ouça a programação e as transmissões da Câmara.', path: '/radio' },
        ],
        quickLinks: [
            { id: 'esic', moduleId: 'esic', enabled: true, title: 'e-SIC', text: 'Solicite informações públicas', path: '/esic-publico' },
            { id: 'agendamentos', moduleId: 'balcao', enabled: true, title: 'Agendamentos', text: 'Acompanhe datas e retornos', path: '/login' },
            { id: 'mensagens', moduleId: 'mensagens', enabled: true, title: 'Mensagens', text: 'Fale com os setores da Câmara', path: '/login' },
            { id: 'noticias', moduleId: 'noticias', enabled: true, title: 'Notícias', text: 'Veja avisos e publicações', path: '#noticias' },
            { id: 'tvCamara', moduleId: 'tvCamara', enabled: true, title: 'TV Câmara', text: 'Assista sessões e vídeos', path: '/tv-camara' },
            { id: 'radioWeb', moduleId: 'radioWeb', enabled: true, title: 'Rádio Câmara', text: 'Ouça ao vivo e confira a programação', path: '/radio' },
        ],
    },
    branding: { logoUrl: '', compactLogoUrl: '', faviconUrl: '', loginCoverUrl: '', homeHeroUrl: '', logoAlt: 'Câmara Municipal' },
    integrations: { publicApiUrl: '', youtubeApiUrl: '', appDownloadUrl: '', privacyUrl: '', supportEmail: '', androidStoreUrl: '', iosStoreUrl: '', legislativeApi: { enabled: false, provider: 'sapl', url: '', responsePath: '', fields: { id: 'id', name: 'nome', cargo: 'nome_parlamentar', party: 'partido.sigla', photo: 'foto', email: 'email', userId: 'userId', summary: 'biografia', materias: 'materias', comissoes: 'comissoes' } }, procurementApi: { enabled: false, provider: 'PNCP', organizationCnpj: DEFAULT_PNCP_ORG_CNPJ, url: 'https://pncp.gov.br/api/consulta/v1/orgaos/{cnpj}/compras', responsePath: '', fields: { id: 'numeroControlePNCP', number: 'numeroCompra', object: 'objetoCompra', supplier: 'nomeRazaoSocialFornecedor', value: 'valorTotalEstimado', status: 'situacaoCompraNome', startDate: 'dataAberturaProposta', endDate: 'dataEncerramentoProposta', detailUrl: 'linkSistemaOrigem' } } },
    email: { enabled: false, provider: 'cloudflare', domain: '', senderName: '', senderEmail: '', replyTo: '', functionsEndpoint: '', routingAddress: '', smtpHost: '', smtpPort: '587', dnsVerified: false },
    notificationTemplates: {
        welcome: { label: 'Boas-vindas', enabled: true, channels: { email: true, push: true }, subject: 'Bem-vindo ao Portal de Serviços', body: '<p>Olá, <strong>{{nome}}</strong>! Seu cadastro foi criado com sucesso.</p>' },
        appointmentConfirmed: { label: 'Agendamento confirmado', enabled: true, channels: { email: true, push: true }, subject: 'Agendamento confirmado', body: '<p>Seu atendimento para <strong>{{data}}</strong> às <strong>{{horario}}</strong> foi confirmado.</p>' },
        documentReady: { label: 'Documento pronto', enabled: true, channels: { email: true, push: true }, subject: 'Seu documento está pronto', body: '<p>Olá, {{nome}}. O documento referente ao protocolo <strong>{{protocolo}}</strong> está pronto.</p>' },
        queueCalled: { label: 'Chamada para atendimento', enabled: true, channels: { email: false, push: true }, subject: 'Sua senha foi chamada', body: '<p>A senha <strong>{{senha}}</strong> foi chamada. Dirija-se ao guichê {{guiche}}.</p>' },
    },
    apiFeatures: { youtube: true, notifications: true, email: true, artificialIntelligence: true, publicBalance: true },
    externalApis: [],
    updates: { upstream: 'teceudesenvolvo/BluPortalServicosCamaras', enabled: true, schedule: 'weekly', autoMerge: false, deployOnMerge: false, deployCommand: 'npm run build' },
};

export const findModuleByPath = path => SYSTEM_MODULES.find(module => (
    [...module.adminPaths, ...module.userPaths].some(prefix => path === prefix || path.startsWith(`${prefix}/`))
));
