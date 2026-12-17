import Esic, { EsicPublico } from './pages/esic/Esic';
import React from 'react';
import { BrowserRouter as Router, Navigate, Routes, Route } from 'react-router-dom';
import './App.css';
import './ouvidoria.css';

// Importa o provedor de autenticação
import { AuthProvider } from './contexts/FirebaseAuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { SystemControlProvider } from './contexts/SystemControlContext';
import { ModuleRoute, OwnerRoute } from './components/SystemRouteGuard';

// Importa as páginas
import HomePage from './pages/HomePage';
import LoginPage from './pages/Login';
import CadastroPage from './pages/Cadastro';
import Perfil from './pages/Perfil';
import NoticiaDetalhe from './pages/NoticiaDetalhe';

// Componentes Globais
import DevelopmentPopup from './components/DevelopmentPopup';
import ThemeToggle from './components/ThemeToggle';

// Páginas Usuário Comum
import DownloadApp from './pages/DownloadApp';
import Painel from './pages/pagesUser/Painel';
import ProconReclamacao from './pages/pagesUser/realizarReclamacaoProcon';
import ProconAtendimentos from './pages/pagesUser/ProconAtendimentos';
import ProconPortal from './pages/pagesUser/ProconPortal';
import ProconAgendamento from './pages/pagesUser/ProconAgendamento';
import AtendimentoJuridico from './pages/pagesUser/AtendimentoJuridico';
import NovoAtendimentoJuridico from './pages/pagesUser/NovoAtendimentoJuridico';
import BalcaoCidadao from './pages/pagesUser/BalcaoCidadao';
import NovoBalcaoCidadao from './pages/pagesUser/NovoBalcaoCidadao';
import Ouvidoria from './pages/pagesUser/Ouvidoria';
import NovaOuvidoria from './pages/pagesUser/NovaOuvidoria';
import NovaOuvidoriaInterna from './pages/pagesUser/NovaOuvidoriaInterna';
import OuvidoriaPublica from './pages/pagesUser/OuvidoriaPublica';
import AcompanharOuvidoriaPublica from './pages/pagesUser/AcompanharOuvidoriaPublica';
import OuvidoriaInstitucional from './pages/pagesUser/OuvidoriaInstitucional';
import Procuradoria from './pages/pagesUser/Procuradoria';
import NovaProcuradoria from './pages/pagesUser/NovaProcuradoria';
import MensagensUsuario from './pages/pagesUser/MensagensUsuario';
import ConfigurarPanico from './pages/pagesUser/ConfigurarPanico';
import SolicitacoesVereadores from './pages/pagesUser/SolicitacoesVereadores';
import Piel from './pages/pagesUser/Piel';
import NovaSolicitacaoVereador from './pages/pagesUser/NovaSolicitacaoVereador';
import AdminBalcaoAgendamentos from './pages/pagesAdmin/AdminBalcaoAgendamentos';
import TvCamara from './pages/pagesUser/TvCamara';
import Microempreendedor from './pages/pagesUser/Microempreendedor';
import NovaMicroempreendedor from './pages/pagesUser/NovaMicroempreendedor';
import AvaliarAtendimento from './pages/pagesUser/AvaliarAtendimento';
import ProcessProtocol from './pages/ProcessProtocol';
import CitizenProtocolPage from './pages/pagesUser/CitizenProtocolPage';
import AdministrativeFieldOperations from './pages/pagesUser/AdministrativeFieldOperations';

import AdminPiel from './pages/pagesAdmin/AdminPiel';
import AdminProcon from './pages/pagesAdmin/AdminProconModule';
import AdminJuridico from './pages/pagesAdmin/AdminJuridico';
import AdminBalcao from './pages/pagesAdmin/AdminBalcao';
import AdminBalcaoSolicitacoes from './pages/pagesAdmin/AdminBalcaoSolicitacoes';
import AdminNoticiasSite from './pages/pagesAdmin/AdminNoticiasSite';
import AdminOuvidoria from './pages/pagesAdmin/AdminOuvidoria';
import AdminProcuradoria from './pages/pagesAdmin/AdminProcuradoria';
import AdminVereadores from './pages/pagesAdmin/AdminVereadores';
import AdminAgendaVereadores from './pages/pagesAdmin/AdminAgendaVereadores';
import AdminLegislativo from './pages/pagesAdmin/AdminLegislativo';
import AdminLegislativeMatter from './pages/pagesAdmin/AdminLegislativeMatter';
import AdminLegislativeCommissionMatter from './pages/pagesAdmin/AdminLegislativeCommissionMatter';
import AdminLegislativeUnit from './pages/pagesAdmin/AdminLegislativeUnit';
import AdminLegislativeEventForm from './pages/pagesAdmin/AdminLegislativeEventForm';
import AdminUsers from './pages/pagesAdmin/AdminUsers';
import AdminMail from './pages/pagesAdmin/AdminMail';
import AdminNotifications from './pages/pagesAdmin/AdminNotifications';
import AdminMensagens from './pages/pagesAdmin/AdminMensagens';
import AdminWhatsApp from './pages/pagesAdmin/AdminWhatsApp';
import RecepcaoAtendimento from './pages/pagesAdmin/RecepcaoAtendimento';
import PainelAtendimento from './pages/pagesAdmin/PainelAtendimento';
import AdminTvCamara from './pages/pagesAdmin/AdminTvCamara';
import RadioWeb from './pages/pagesUser/RadioWeb';
import AdminRadioWeb from './pages/pagesAdmin/AdminRadioWeb';
import AdminMicroempreendedor from './pages/pagesAdmin/AdminMicroempreendedor';
import AdminAvaliacoes from './pages/pagesAdmin/AdminAvaliacoes';
import AdminDashboard from './pages/pagesAdmin/AdminDashboard';
import ProtocolWorkspacePage from './pages/ProtocolWorkspacePage';
import ContractsModulePage from './modules/contracts';
import InventoryModulePage from './modules/inventory';
import AssetsModulePage from './modules/assets';
import MaintenanceModulePage from './modules/maintenance';
import FleetModulePage from './modules/fleet';
import DocumentManagementPage from './modules/ged';
import AdministrativeReports from './pages/pagesAdmin/AdministrativeReports';
import SupplierPortal from './pages/pagesUser/SupplierPortal';
import CompanyRegistration from './pages/CompanyRegistration';
import AdminEscolaParlamento from './pages/pagesAdmin/AdminEscolaParlamento';
import EscolaParlamento from './pages/pagesUser/EscolaParlamento';
import NoticiasPortal from './pages/pagesUser/NoticiasPortal';
import VereadorComunica from './pages/pagesUser/VereadorComunica';
import VereadorPublico from './pages/VereadorPublico';
import MeusCursosEscola from './pages/pagesUser/MeusCursosEscola';
import CursoEscolaPlayer from './pages/pagesUser/CursoEscolaPlayer';
import LegislativoPublico from './pages/LegislativoPublico';
import AdminAtendimentosGuiches from './pages/pagesAdmin/AdminAtendimentosGuiches';
import LegislativeVotingPanel from './pages/LegislativeVotingPanel';
import SystemControl from './pages/pagesAdmin/SystemControl';
import ScheduledPopupHost from './components/ScheduledPopupHost';
import InstallationWizard from './pages/InstallationWizard';
import { hasRuntimeFirebaseConfig } from "./services/firebaseApi.js";


function App() {
  if (!hasRuntimeFirebaseConfig) {
    return <ThemeProvider><Router><Routes><Route path="/instalacao" element={<InstallationWizard />} /><Route path="*" element={<Navigate to="/instalacao" replace />} /></Routes></Router></ThemeProvider>;
  }
  return (
    // 1. Envolve toda a aplicação com o AuthProvider
    <ThemeProvider>
      <AuthProvider>
        <SystemControlProvider>
        <Router>
        <DevelopmentPopup />
        <ScheduledPopupHost />
        <ThemeToggle />
        <Routes>
          <Route path="/instalacao" element={<InstallationWizard />} />
          {/* Sem Login */}
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/cadastro" element={<CadastroPage />} />
          <Route path="/cadastro/empresa" element={<ModuleRoute surface="portal" enabledBy="contratos"><CompanyRegistration /></ModuleRoute>} />
          <Route path="/download-app" element={<DownloadApp />} />
          <Route path="/perfil" element={<Perfil />} />
          <Route path="/vereador/comunica" element={<VereadorComunica />} />
          <Route path="/vereador/:vereadorId" element={<VereadorPublico />} />
          <Route path="/noticia/:id" element={<NoticiaDetalhe />} />
          <Route path="/esic-publico" element={<EsicPublico />} />
          <Route path="/esic" element={<ModuleRoute surface="portal"><Esic /></ModuleRoute>} />
          <Route path="/admin-esic" element={<ModuleRoute surface="admin"><Esic admin /></ModuleRoute>} />
          <Route path="/ouvidoria-publica" element={<OuvidoriaPublica />} />
          <Route path="/ouvidoria-publica/nova" element={<NovaOuvidoria />} />
          <Route path="/ouvidoria-publica/acompanhar" element={<AcompanharOuvidoriaPublica />} />
          <Route path="/ouvidoria-publica/:page" element={<OuvidoriaInstitucional />} />
          <Route path="/legislativo-publico" element={<LegislativoPublico />} />

          {/* Com Login - Usuário Comum */}
          <Route path="/dashboard" element={<Painel />} />
          <Route path="/protocolo" element={<ModuleRoute surface="portal"><CitizenProtocolPage /></ModuleRoute>} />
          <Route path="/protocolo/novo" element={<ModuleRoute surface="portal"><CitizenProtocolPage /></ModuleRoute>} />
          <Route path="/protocolo/pendencias" element={<ModuleRoute surface="portal"><CitizenProtocolPage /></ModuleRoute>} />
          <Route path="/protocolo/consultar" element={<ModuleRoute surface="portal"><CitizenProtocolPage /></ModuleRoute>} />
          <Route path="/protocolo/:processId" element={<ModuleRoute surface="portal"><CitizenProtocolPage /></ModuleRoute>} />
          <Route path="/procon" element={<ModuleRoute surface="portal"><ProconPortal /></ModuleRoute>} />
          <Route path="/procon/reclamacao" element={<ModuleRoute surface="portal"><ProconReclamacao /></ModuleRoute>} />
          <Route path="/procon/agendar" element={<ModuleRoute surface="portal"><ProconAgendamento /></ModuleRoute>} />
          <Route path="/procon-atendimentos" element={<ModuleRoute surface="portal"><ProconAtendimentos /></ModuleRoute>} />
          <Route path="/juridico" element={<ModuleRoute surface="portal"><AtendimentoJuridico /></ModuleRoute>} />
          <Route path="/juridico/novo" element={<ModuleRoute surface="portal"><NovoAtendimentoJuridico /></ModuleRoute>} />
          <Route path="/balcao" element={<ModuleRoute surface="portal"><BalcaoCidadao /></ModuleRoute>} />
          <Route path="/balcao/novo" element={<ModuleRoute surface="portal"><NovoBalcaoCidadao /></ModuleRoute>} />
          <Route path="/ouvidoria" element={<ModuleRoute surface="portal"><Ouvidoria /></ModuleRoute>} />
          <Route path="/ouvidoria/nova" element={<ModuleRoute surface="portal"><NovaOuvidoriaInterna /></ModuleRoute>} />
          <Route path="/procuradoria" element={<ModuleRoute surface="portal"><Procuradoria /></ModuleRoute>} />
          <Route path="/procuradoria/nova" element={<ModuleRoute surface="portal"><NovaProcuradoria /></ModuleRoute>} />
          <Route path="/mensagens" element={<ModuleRoute surface="portal"><MensagensUsuario /></ModuleRoute>} />
          <Route path="/procuradoria/panico-config" element={<ModuleRoute surface="portal"><ConfigurarPanico /></ModuleRoute>} />
          <Route path="/vereadores" element={<ModuleRoute surface="portal"><SolicitacoesVereadores /></ModuleRoute>} />
          <Route path="/vereadores/nova" element={<ModuleRoute surface="portal"><NovaSolicitacaoVereador /></ModuleRoute>} />
          <Route path="/piel" element={<ModuleRoute surface="portal"><Piel /></ModuleRoute>} />
          <Route path="/tv-camara" element={<ModuleRoute surface="portal"><TvCamara /></ModuleRoute>} />
          <Route path="/radio" element={<ModuleRoute surface="portal"><RadioWeb /></ModuleRoute>} />
          <Route path="/noticias" element={<ModuleRoute surface="portal"><NoticiasPortal /></ModuleRoute>} />
          <Route path="/escola-parlamento" element={<ModuleRoute surface="portal"><EscolaParlamento /></ModuleRoute>} />
          <Route path="/escola-parlamento/meus-cursos" element={<ModuleRoute surface="portal"><MeusCursosEscola /></ModuleRoute>} />
          <Route path="/escola-parlamento/curso/:courseId" element={<ModuleRoute surface="portal"><CursoEscolaPlayer /></ModuleRoute>} />
          <Route path="/microempreendedor" element={<ModuleRoute surface="portal"><Microempreendedor /></ModuleRoute>} />
          <Route path="/microempreendedor/novo" element={<ModuleRoute surface="portal"><NovaMicroempreendedor /></ModuleRoute>} />
          <Route path="/avaliar-atendimento/:protocolo" element={<ModuleRoute surface="portal"><AvaliarAtendimento /></ModuleRoute>} />
          <Route path="/operacoes/:moduleId" element={<ModuleRoute surface="app"><AdministrativeFieldOperations /></ModuleRoute>} />

          {/* Com Login - Admin */}
          <Route path="/admin-procon" element={<ModuleRoute surface="admin"><AdminProcon /></ModuleRoute>} />
          <Route path="/admin-dashboard" element={<AdminDashboard />} />
          <Route path="/admin-protocolo" element={<ModuleRoute surface="admin"><ProcessProtocol admin /></ModuleRoute>} />
          <Route path="/admin/protocolo" element={<ModuleRoute surface="admin"><ProcessProtocol admin /></ModuleRoute>} />
          <Route path="/admin/protocolo/novo" element={<ModuleRoute surface="admin"><ProcessProtocol admin /></ModuleRoute>} />
          <Route path="/admin/protocolo/*" element={<ModuleRoute surface="admin"><ProtocolWorkspacePage /></ModuleRoute>} />
          <Route path="/admin/protocolo/processo/:processId" element={<ModuleRoute surface="admin"><ProtocolWorkspacePage /></ModuleRoute>} />
          {/* Rotas estáticas precisam existir para que "novo" não seja
              interpretado como um contractId pela rota dinâmica. */}
          <Route path="/admin/contratos/novo" element={<ModuleRoute surface="admin"><ContractsModulePage /></ModuleRoute>} />
          <Route path="/admin/contratos/lista" element={<ModuleRoute surface="admin"><ContractsModulePage /></ModuleRoute>} />
          <Route path="/admin/contratos/meus" element={<ModuleRoute surface="admin"><ContractsModulePage /></ModuleRoute>} />
          <Route path="/admin/contratos/fiscalizacoes" element={<ModuleRoute surface="admin"><ContractsModulePage /></ModuleRoute>} />
          <Route path="/admin/contratos/ocorrencias" element={<ModuleRoute surface="admin"><ContractsModulePage /></ModuleRoute>} />
          <Route path="/admin/contratos/obrigacoes" element={<ModuleRoute surface="admin"><ContractsModulePage /></ModuleRoute>} />
          <Route path="/admin/contratos/:contractId" element={<ModuleRoute surface="admin"><ContractsModulePage /></ModuleRoute>} />
          <Route path="/admin/contratos/*" element={<ModuleRoute surface="admin"><ContractsModulePage /></ModuleRoute>} />
          <Route path="/admin/almoxarifado/*" element={<ModuleRoute surface="admin"><InventoryModulePage /></ModuleRoute>} />
          <Route path="/admin/patrimonio/*" element={<ModuleRoute surface="admin"><AssetsModulePage /></ModuleRoute>} />
          <Route path="/admin/manutencao/*" element={<ModuleRoute surface="admin"><MaintenanceModulePage /></ModuleRoute>} />
          <Route path="/admin/frotas/*" element={<ModuleRoute surface="admin"><FleetModulePage /></ModuleRoute>} />
          <Route path="/admin/ged/*" element={<ModuleRoute surface="admin"><DocumentManagementPage /></ModuleRoute>} />
          <Route path="/admin-relatorios" element={<ModuleRoute surface="admin"><AdministrativeReports /></ModuleRoute>} />
          <Route path="/admin-juridico" element={<ModuleRoute surface="admin"><AdminJuridico /></ModuleRoute>} />
          <Route path="/admin-noticias" element={<ModuleRoute surface="admin"><AdminNoticiasSite /></ModuleRoute>} />
          <Route path="/admin-balcao" element={<ModuleRoute surface="admin"><AdminBalcao /></ModuleRoute>} />
          <Route path="/admin-balcao/solicitacoes" element={<ModuleRoute surface="admin"><AdminBalcaoSolicitacoes /></ModuleRoute>} />
          <Route path="/admin-ouvidoria" element={<ModuleRoute surface="admin"><AdminOuvidoria /></ModuleRoute>} />
          <Route path="/admin-procuradoria" element={<ModuleRoute surface="admin"><AdminProcuradoria /></ModuleRoute>} />
          <Route path="/admin-vereadores" element={<ModuleRoute surface="admin"><AdminVereadores /></ModuleRoute>} />
          <Route path="/admin-agenda-vereadores" element={<ModuleRoute surface="admin"><AdminAgendaVereadores /></ModuleRoute>} />
          <Route path="/admin-legislativo" element={<ModuleRoute surface="admin"><AdminLegislativo /></ModuleRoute>} />
          <Route path="/fornecedor" element={<ModuleRoute surface="portal" moduleId="contratos" enabledBy="contratos"><SupplierPortal /></ModuleRoute>} />
          <Route path="/painel-votacao/:sessionId" element={<LegislativeVotingPanel />} />
          <Route path="/admin-legislativo/sessao/nova" element={<ModuleRoute surface="admin"><AdminLegislativeEventForm mode="session" /></ModuleRoute>} />
          <Route path="/admin-legislativo/sessao/:unitId/controles" element={<ModuleRoute surface="admin"><AdminLegislativeUnit /></ModuleRoute>} />
          <Route path="/admin-legislativo/:unitType/:unitId/trabalho" element={<ModuleRoute surface="admin"><AdminLegislativeUnit /></ModuleRoute>} />
          <Route path="/admin-legislativo/comissao/:commissionId/reuniao/nova" element={<ModuleRoute surface="admin"><AdminLegislativeEventForm mode="commission-meeting" /></ModuleRoute>} />
          <Route path="/admin-legislativo/comissao/:commissionId/materia/:matterId" element={<ModuleRoute surface="admin"><AdminLegislativeCommissionMatter /></ModuleRoute>} />
          <Route path="/admin-legislativo/materia/:matterId" element={<ModuleRoute surface="admin"><AdminLegislativeMatter /></ModuleRoute>} />
          <Route path="/admin-legislativo/:unitType/:unitId" element={<ModuleRoute surface="admin"><AdminLegislativeUnit /></ModuleRoute>} />
          <Route path="/admin-users" element={<ModuleRoute surface="admin"><AdminUsers /></ModuleRoute>} />
          <Route path="/admin-piel" element={<ModuleRoute surface="admin"><AdminPiel /></ModuleRoute>} />
          <Route path="/admin-balcao/agendamentos" element={<ModuleRoute surface="admin"><AdminBalcaoAgendamentos /></ModuleRoute>} />
          <Route path="/admin-balcao/atendimentos-guiches" element={<ModuleRoute surface="admin"><AdminAtendimentosGuiches /></ModuleRoute>} />
          <Route path="/admin-mail" element={<ModuleRoute surface="admin"><AdminMail /></ModuleRoute>} />
          <Route path="/admin-notifications" element={<AdminNotifications />} />
          <Route path="/admin-mensagens" element={<ModuleRoute surface="admin"><AdminMensagens /></ModuleRoute>} />
          <Route path="/admin-whatsapp" element={<ModuleRoute surface="admin"><AdminWhatsApp /></ModuleRoute>} />
          <Route path="/admin-tv-camara" element={<ModuleRoute surface="admin"><AdminTvCamara /></ModuleRoute>} />
          <Route path="/admin-radio" element={<ModuleRoute surface="admin"><AdminRadioWeb /></ModuleRoute>} />
          <Route path="/admin-microempreendedor" element={<ModuleRoute surface="admin"><AdminMicroempreendedor /></ModuleRoute>} />
          <Route path="/admin-avaliacoes" element={<ModuleRoute surface="admin"><AdminAvaliacoes /></ModuleRoute>} />
          <Route path="/admin-escola-parlamento" element={<ModuleRoute surface="admin"><AdminEscolaParlamento /></ModuleRoute>} />
          <Route path="/admin-migration" element={<Navigate to="/controle-sistema" replace />} />
          <Route path="/recepcao" element={<ModuleRoute surface="admin"><RecepcaoAtendimento /></ModuleRoute>} />
          <Route path="/painel-atendimento" element={<PainelAtendimento />} />
          <Route path="/controle-sistema" element={<OwnerRoute><SystemControl /></OwnerRoute>} />

        </Routes>
        </Router>
        </SystemControlProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
