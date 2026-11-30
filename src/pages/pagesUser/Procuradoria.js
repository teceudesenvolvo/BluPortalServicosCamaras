import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/FirebaseAuthContext';
import { firestore } from "../../services/firebaseApi.js";
import Sidebar from '../../components/Sidebar';
import { callFirebaseFunction, collection, query, where, onSnapshot, doc, getDoc } from "../../services/firebaseApi.js";
import { SectorAppointment } from '../../components/SectorScheduling';

// Ícones
import { LiaPlusSolid, LiaTimesSolid, LiaShieldAltSolid, LiaExclamationTriangleSolid } from "react-icons/lia";

// Componente Modal para exibir detalhes
const SolicitacaoModal = ({ solicitacao, onClose }) => {
    if (!solicitacao) return null;

    const { dadosSolicitacao, status, dataSolicitacao } = solicitacao;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>Detalhes da Solicitação</h3>
                    <button onClick={onClose} className="modal-close-btn">
                        <LiaTimesSolid />
                    </button>
                </div>
                <div className="modal-body">
                    <div className="detail-item"><strong>Status:</strong> <span className={`status-badge ${getStatusClass(status)}`}>{status}</span></div>
                    <div className="detail-item"><strong>Data da Solicitação:</strong> {new Date(dataSolicitacao).toLocaleDateString('pt-BR')}</div>
                    <hr />
                    <h4>Detalhes</h4>
                    <div className="detail-item"><strong>Tipo de Atendimento:</strong> {dadosSolicitacao?.tipoAtendimento || 'N/A'}</div>
                    <div className="detail-item"><strong>Assunto:</strong> {dadosSolicitacao?.assunto || 'N/A'}</div>
                    <div className="detail-item"><strong>Descrição:</strong></div>
                    <p className="detail-description">{dadosSolicitacao?.descricao || 'N/A'}</p>
                    {status === 'Agendado' && <div className="appointment-confirmed"><strong>Agendamento:</strong> {solicitacao.appointmentDate} às {solicitacao.appointmentTime}</div>}
                    {status === 'Agendamento Liberado' && <SectorAppointment collectionName="procuradoria-mulher" configCollection="procuradoria-config" request={solicitacao} sectorLabel="Procuradoria da Mulher" />}
                </div>
            </div>
        </div>
    );
};

const getStatusClass = (status) => {
    switch (status) {
        case 'Recebida': return 'status-pending';
        case 'Em Acolhimento': return 'status-in-progress';
        case 'Agendamento Liberado': return 'status-in-progress';
        case 'Agendado': return 'status-in-progress';
        case 'Encaminhada': return 'status-in-progress';
        case 'Concluída': return 'status-completed';
        default: return '';
    }
};

const Procuradoria = () => {
    const navigate = useNavigate();
    const { currentUser } = useAuth();
    const [solicitacoes, setSolicitacoes] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [loggedInUserData, setLoggedInUserData] = useState(null);
    const [selectedSolicitacao, setSelectedSolicitacao] = useState(null);
    const [panicSubmitting, setPanicSubmitting] = useState(false);

    const handlePanicClick = async () => {
        if (panicSubmitting || !currentUser) return;
        if (!window.confirm("Tem certeza que deseja acionar o botão de pânico? Uma mensagem de ajuda será preparada para envio.")) {
            return;
        }

        setPanicSubmitting(true);
        try {
            let data = null;
            try {
                const configRef = doc(firestore, 'procuradoria-mulher-btn-panico', currentUser.uid);
                const snapshot = await getDoc(configRef);
                data = snapshot.exists() ? snapshot.data() : null;
            } catch (configError) {
                console.error('Não foi possível ler o telefone de confiança:', configError);
            }

            const position = navigator.geolocation ? await new Promise(resolve => {
                navigator.geolocation.getCurrentPosition(
                    result => resolve(result.coords),
                    () => resolve(null),
                    { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
                );
            }) : null;
            const latitude = position?.latitude ?? null;
            const longitude = position?.longitude ?? null;
            const mapsLink = position ? `https://www.google.com/maps?q=${latitude},${longitude}` : '';

            let alertRegistered = false;
            try {
                await callFirebaseFunction('createPanicAlert', { latitude, longitude });
                alertRegistered = true;
            } catch (registrationError) {
                console.error('Falha ao registrar alerta no painel:', registrationError);
            }

            if (!data?.telefone) {
                alert(alertRegistered
                    ? 'Alerta registrado e equipe da Procuradoria notificada. Para também avisar seu contato de confiança por SMS, configure um telefone na opção “Configurar Pânico”.'
                    : 'Não foi possível registrar o alerta. Acione diretamente o serviço de emergência.');
                if (!alertRegistered) return;
                return;
            }

            const locationText = mapsLink ? ` Minha localização aproximada é: ${mapsLink}` : '';
            const mensagem = `SOCORRO! Preciso de ajuda urgente.${locationText}`;
            alert(alertRegistered
                ? 'Alerta registrado e equipe da Procuradoria notificada. Agora será aberta a mensagem para seu contato de confiança. Toque em enviar no aplicativo de SMS.'
                : 'Não foi possível registrar o alerta no painel. A mensagem para seu contato será aberta; toque em enviar e tente avisar a Procuradoria por outro meio.');
            window.location.href = `sms:${data.telefone}?body=${encodeURIComponent(mensagem)}`;
        } catch (panicError) {
            console.error('Falha ao registrar alerta de pânico:', panicError);
            alert('Não foi possível registrar o alerta no painel. Tente novamente ou acione diretamente o serviço de emergência.');
        } finally {
            setPanicSubmitting(false);
        }
    };

    useEffect(() => {
        const fetchSolicitacoes = () => {
            if (!currentUser) {
                navigate('/login');
                return;
            }

            setLoading(true);
            const solicitacoesRef = collection(firestore, 'procuradoria-mulher');
            const q = query(solicitacoesRef, where('userId', '==', currentUser.uid));

            const unsubscribe = onSnapshot(q, (snapshot) => {
                const solicitacoesList = snapshot.docs.map(docSnap => ({
                    id: docSnap.id,
                    ...docSnap.data(),
                    timestamp: docSnap.data().dataSolicitacao?.toMillis 
                        ? docSnap.data().dataSolicitacao.toMillis() 
                        : (docSnap.data().dataSolicitacao || 0)
                })).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

                setSolicitacoes(solicitacoesList);
                setLoading(false);
            }, (err) => {
                console.error("Erro ao buscar solicitações:", err);
                setError("Não foi possível carregar suas solicitações.");
                setLoading(false);
            });

            return unsubscribe;
        };

        const unsubscribe = fetchSolicitacoes();
        return () => unsubscribe && unsubscribe();
    }, [currentUser, navigate]);


    const fetchUserProfile = useCallback(async () => {
        if (!currentUser) return;
        const userRef = doc(firestore, 'users', currentUser.uid);
        try {
            const snapshot = await getDoc(userRef);
            if (snapshot.exists()) {
                const userData = snapshot.data();
                setLoggedInUserData({
                    nome: userData.name || currentUser.email,
                    tipo: userData.tipo || 'Cidadão',
                    sexo: userData.sexo, // Adiciona o sexo para a lógica do botão
                });
            } else {
                setLoggedInUserData({ nome: currentUser.displayName || 'Usuário', tipo: 'Cidadão' });
            }
        } catch (error) {
            console.error("Erro ao buscar perfil do usuário:", error);
        }
    }, [currentUser]);

    useEffect(() => { fetchUserProfile(); }, [fetchUserProfile]);

    const handleNavigation = (path) => navigate(path);
    const handleOpenModal = (solicitacao) => setSelectedSolicitacao(solicitacao);

    return (
        <div className="dashboard-layout">
            <Sidebar onItemClick={handleNavigation} />
            <div className="dashboard-content">
                <header className="page-header-container">
                    <div className="header-title-section">
                        <h1>Câmara Municipal de Paraipaba</h1>
                        <p style={{ color: '#ff15ffff' }}>Procuradoria da Mulher - Meus Atendimentos</p>
                    </div>
                    <div className="user-profile">
                        <div className="user-text">
                            <p className="user-name-display">{loggedInUserData?.nome || currentUser?.email}</p>
                            <p className="user-type-display">{loggedInUserData?.tipo || 'Cidadão'}</p>
                        </div>
                        <div className="user-avatar"></div>
                    </div>
                </header>

                <div className="page-actions-bar">
                    <div className="page-actions-buttons">
                        {loggedInUserData?.sexo === 'feminino' && (
                            <>
                                <button className="btn-secondary" onClick={() => navigate('/procuradoria/panico-config')}>
                                    <LiaShieldAltSolid size={18} style={{ marginRight: '8px' }} />
                                    Configurar Pânico
                                </button>
                                <button className="btn-danger" onClick={handlePanicClick} disabled={panicSubmitting}>
                                    <LiaExclamationTriangleSolid size={18} style={{ marginRight: '8px' }} />
                                    Botão de Pânico
                                </button>
                            </>
                        )}
                        <button className="btn-send-solicita" onClick={() => navigate('/procuradoria/nova')}>
                            <LiaPlusSolid size={18} style={{ marginRight: '8px' }} />
                            Novo Atendimento
                        </button>
                    </div>
                </div>

                <div className="data-list-container">
                    {loading && <p>Carregando atendimentos...</p>}
                    {error && <p className="error-message">{error}</p>}
                    {!loading && solicitacoes.length === 0 && !error && (
                        <p>Você ainda não possui nenhum atendimento identificado registrado.</p>
                    )}
                    {!loading && solicitacoes.length > 0 && (
                        <ul className="data-list">
                            {solicitacoes.map(item => (
                                <li key={item.id} className="data-list-item" onClick={() => handleOpenModal(item)}>
                                    <div className="item-main-info">
                                        <strong>Assunto: {item.dadosSolicitacao?.assunto || 'Não especificado'}</strong>
                                        <span>Data: {new Date(item.dataSolicitacao).toLocaleDateString('pt-BR')}</span>
                                    </div>
                                    <div className="item-status">
                                        <span className={`status-badge ${getStatusClass(item.status)}`}>
                                            {item.status}
                                        </span>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <SolicitacaoModal solicitacao={selectedSolicitacao} onClose={() => setSelectedSolicitacao(null)} />
            </div>
        </div>
    );
};

export default Procuradoria;
