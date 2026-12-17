import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
    collection, query, where, getDocs, doc,
    limit, addDoc, serverTimestamp, writeBatch
} from "../../services/firebaseApi.js";
import { onAuthStateChanged } from "../../services/firebaseApi.js";
import { firestore, auth } from "../../services/firebaseApi.js";
import config from '../../config';
import { useSystemControl } from '../../contexts/SystemControlContext';
import { fetchLegislativeCouncilors } from '../../utils/legislativeCouncilors';
import AdminSidebar from '../../components/AdminSidebar';
import { printTableReport } from '../../utils/printReport';
import { LiaTimesSolid, LiaSaveSolid, LiaUserEditSolid, LiaEnvelopeSolid, LiaSearchSolid, LiaFilterSolid, LiaPrintSolid } from "react-icons/lia";

// Modal para Edição de Usuário
const UserEditModal = ({ user, onClose, onSave }) => {
    const [editedUser, setEditedUser] = useState(null);
    const [vereadores, setVereadores] = useState([]);
    const [loadingVereadores, setLoadingVereadores] = useState(false);
    const { settings } = useSystemControl();

    useEffect(() => {
        if (user) {
            setEditedUser({ ...user });
        }
    }, [user]);

    useEffect(() => {
        let active = true;
        const loadVereadores = async () => {
            setLoadingVereadores(true);
            try {
                const externos = await fetchLegislativeCouncilors(settings);
                if (externos) {
                    if (active) setVereadores(externos.map(item => ({ ...item, source: 'legislativeApi' })));
                    return;
                }
                const snapshot = await getDocs(collection(firestore, 'vereadores'));
                if (active) setVereadores(snapshot.docs.map(item => ({ id: item.id, ...item.data(), source: 'firebase' })));
            } catch (error) {
                console.warn('Não foi possível consultar a API legislativa; usando os vereadores cadastrados no portal.', error);
                try {
                    const snapshot = await getDocs(collection(firestore, 'vereadores'));
                    if (active) setVereadores(snapshot.docs.map(item => ({ id: item.id, ...item.data(), source: 'firebase' })));
                } catch (fallbackError) {
                    console.error('Não foi possível carregar os vereadores.', fallbackError);
                    if (active) setVereadores([]);
                }
            } finally {
                if (active) setLoadingVereadores(false);
            }
        };
        loadVereadores();
        return () => { active = false; };
    }, [settings]);

    if (!user || !editedUser) return null;

    const handleChange = (e) => {
        const { name, value } = e.target;
        if (name === 'vereadorPublicoId') {
            const vereador = vereadores.find(item => item.id === value);
            setEditedUser(prev => ({
                ...prev,
                vereadorPublicoId: value,
                vereadorSource: vereador?.source || 'firebase',
                vereadorNome: vereador?.name || vereador?.nome || '',
            }));
            return;
        }
        setEditedUser(prev => ({ ...prev, [name]: value }));
    };

    const handleSave = () => {
        onSave(user.uid, editedUser, vereadores.find(item => item.id === editedUser.vereadorPublicoId));
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>Editar Usuário: {user.name || user.email}</h3>
                    <button onClick={onClose} className="modal-close-btn"><LiaTimesSolid /></button>
                </div>
                <div className="modal-body">
                    <div className="data-sections-grid">
                        <div className="data-card">
                            <div className="card-header"><h3>Dados Pessoais</h3></div>
                            <div className="data-item-edit"><label>Nome:</label><input type="text" name="name" value={editedUser.name || ''} onChange={handleChange} /></div>
                            <div className="data-item-edit"><label>Email:</label><input type="email" name="email" value={editedUser.email || ''} onChange={handleChange} disabled /></div>
                            <div className="data-item-edit"><label>Telefone:</label><input type="tel" name="phone" value={editedUser.telefone || ''} onChange={handleChange} /></div>
                            <div className="data-item-edit"><label>CPF:</label><input type="text" name="cpf" value={editedUser.cpf || ''} onChange={handleChange} /></div>
                            <div className="data-item-edit"><label>Sexo:</label><input type="text" name="sexo" value={editedUser.sexo || ''} onChange={handleChange} /></div>
                            <div className="data-item-edit"><label>Estado Civil:</label><input type="text" name="estadoCivil" value={editedUser.estadoCivil || ''} onChange={handleChange} /></div>
                        </div>
                        <div className="data-card">
                            <div className="card-header"><h3>Endereço</h3></div>
                            <div className="data-item-edit"><label>CEP:</label><input type="text" name="cep" value={editedUser.cep || ''} onChange={handleChange} /></div>
                            <div className="data-item-edit"><label>Endereço:</label><input type="text" name="address" value={editedUser.address || ''} onChange={handleChange} /></div>
                            <div className="data-item-edit"><label>Número:</label><input type="text" name="numero" value={editedUser.numero || ''} onChange={handleChange} /></div>
                            <div className="data-item-edit"><label>Complemento:</label><input type="text" name="complemento" value={editedUser.complemento || ''} onChange={handleChange} /></div>
                            <div className="data-item-edit"><label>Bairro:</label><input type="text" name="neighborhood" value={editedUser.neighborhood || ''} onChange={handleChange} /></div>
                            <div className="data-item-edit"><label>Cidade:</label><input type="text" name="city" value={editedUser.city || ''} onChange={handleChange} /></div>
                            <div className="data-item-edit"><label>Estado:</label><input type="text" name="state" value={editedUser.state || ''} onChange={handleChange} /></div>
                        </div>
                    </div>
                    <div className="data-card" style={{ marginTop: '20px' }}>
                        <div className="card-header"><h3>Permissões</h3></div>
                        <div className="data-item-edit">
                            <label>Tipo de Usuário:</label>
                            <select name="tipo" value={editedUser.tipo || 'Cidadão'} onChange={handleChange}>
                                <option value="Admin">Admin</option>
                                <option value="Vereador">Vereador</option>
                                <option value="Assessor">Assessor</option>
                                <option value="Juridico">Juridico</option>
                                <option value="Procuradoria">Procuradoria</option>
                                <option value="Procon">Procon</option>
                                <option value="Ouvidoria">Ouvidoria</option>
                                <option value="Balcão">Balcão</option>
                                <option value="Microempreendedor">Microempreendedor</option>
                                <option value="Recepção">Recepção</option>
                                <option value="Cidadão">Cidadão</option>
                            </select>
                        </div>
                        {editedUser.tipo === 'Vereador' && <div className="data-item-edit"><label>Vincular ao vereador público:</label><select name="vereadorPublicoId" required value={editedUser.vereadorPublicoId || ''} onChange={handleChange} disabled={loadingVereadores}><option value="">{loadingVereadores ? 'Carregando vereadores...' : 'Selecione o vereador'}</option>{vereadores.map(item => <option key={item.id} value={item.id}>{item.name || item.nome}{item.external ? ' — API legislativa' : ''}</option>)}</select><small>{settings?.integrations?.legislativeApi?.enabled ? 'A lista é fornecida pela API legislativa configurada no Controle do Sistema.' : 'A lista usa os vereadores públicos cadastrados no portal.'}</small></div>}
                        {editedUser.tipo === 'Assessor' && <div className="data-item-edit"><label>Equipe do vereador:</label><select name="gabineteId" required value={editedUser.gabineteId || ''} onChange={handleChange} disabled={loadingVereadores}><option value="">{loadingVereadores ? 'Carregando gabinetes...' : 'Selecione o gabinete'}</option>{vereadores.map(item => <option key={item.id} value={item.userId || ''} disabled={!item.userId}>{item.name || item.nome}{!item.userId ? ' — vereador ainda não vinculado ao portal' : ''}</option>)}</select><small>O assessor só pode ser incluído após o vereador correspondente estar vinculado a um usuário do portal.</small></div>}
                    </div>
                    <div className="form-actions" style={{ marginTop: '20px' }}>
                        <button onClick={handleSave} className="btn-primary">
                            <LiaSaveSolid /> Salvar Alterações
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

// Novo Modal para Envio de Email em Massa
const SendEmailModal = ({ onClose, onSend, loading, currentBatchStartIndex, totalUsers, batchSize }) => {
    const [subject, setSubject] = useState('');
    const [body, setBody] = useState('');

    const currentBatchEndIndex = Math.min(currentBatchStartIndex + batchSize, totalUsers);
    const isLastBatch = currentBatchEndIndex >= totalUsers;

    const handleSendClick = () => {
        if (!subject.trim() || !body.trim()) {
            alert('Por favor, preencha o assunto e o corpo do e-mail.');
            return;
        }
        onSend(subject, body);
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px', width: '90%' }}>
                <div className="modal-header">
                    <h3>Enviar E-mail para Todos os Usuários</h3>
                    <button onClick={onClose} className="modal-close-btn"><LiaTimesSolid /></button>
                </div>
                <div className="modal-body">
                    {totalUsers > 0 && (
                        <p style={{ marginBottom: '15px', fontSize: '0.9rem', color: '#666' }}>
                            Enviando para usuários {currentBatchStartIndex + 1} a {currentBatchEndIndex} de {totalUsers}.
                        </p>
                    )}
                    <div className="form-group">
                        <label>Assunto:</label>
                        <input
                            type="text"
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                            className="form-input"
                            placeholder="Assunto do e-mail"
                        />
                    </div>
                    <div className="form-group" style={{ marginTop: '15px' }}>
                        <label>Corpo do E-mail:</label>
                        <textarea
                            value={body}
                            onChange={(e) => setBody(e.target.value)}
                            className="form-input"
                            rows="10"
                            placeholder="Digite o conteúdo do e-mail aqui..."
                        ></textarea>
                    </div>
                    <div className="form-actions" style={{ marginTop: '20px' }}>
                        <button onClick={handleSendClick} className="btn-primary" disabled={loading}>
                            <LiaEnvelopeSolid style={{ marginRight: '8px' }} />
                            {loading ? 'Enviando Lote...' : (isLastBatch ? 'Finalizar Envio' : 'Enviar Próximo Lote')}
                        </button>
                        <button onClick={onClose} className="btn-secondary" disabled={loading} style={{ marginLeft: '10px' }}>
                            Cancelar
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};



// Componente Principal
const AdminUsersDashboard = () => {
    const navigate = useNavigate();
    const [isAuthReady, setIsAuthReady] = useState(false);
    const [loading, setLoading] = useState(false);
    const [searchError, setSearchError] = useState('');
    const [users, setUsers] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterTipo, setFilterTipo] = useState('Todos');
    const [filterCpf, setFilterCpf] = useState('');
    const [filterPhone, setFilterPhone] = useState('');
    const [filterCity, setFilterCity] = useState('');
    const [filterState, setFilterState] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    
    // Paginação
    const [currentPage, setCurrentPage] = useState(1);
    const [cursors, setCursors] = useState([null]);
    const [lastDoc, setLastDoc] = useState(null);
    const [isLastPage, setIsLastPage] = useState(false);

    const hasActiveFilters = !!(searchTerm || filterTipo !== 'Todos' || filterCpf || filterPhone || filterCity || filterState);

    const BATCH_SIZE = 20; // Define o tamanho do lote
    const [currentBatchStartIndex, setCurrentBatchStartIndex] = useState(0); 
    const [showEmailModal, setShowEmailModal] = useState(false);
    const [showUserReportModal, setShowUserReportModal] = useState(false);
    const [reportStartDate, setReportStartDate] = useState(() => new Date().toLocaleDateString('en-CA'));
    const [reportEndDate, setReportEndDate] = useState(() => new Date().toLocaleDateString('en-CA'));
    const [reportTipo, setReportTipo] = useState('Todos');
    const [reportRows, setReportRows] = useState([]);
    const [reportLoading, setReportLoading] = useState(false);
    const [reportError, setReportError] = useState('');

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (user) {
                setIsAuthReady(true);
            } else {
                navigate('/');
            }
        });
        return () => unsubscribe();
    }, [navigate]);

    // Busca pontual: a coleção inteira nunca é baixada para a tela.
    const fetchUsers = useCallback(async () => {
        const term = searchTerm.trim();
        if (!term) {
            setSearchError('Informe o e-mail, nome completo ou CPF do usuário para pesquisar.');
            setUsers([]);
            return;
        }
        setLoading(true);
        setSearchError('');
        try {
            const usersRef = collection(firestore, 'users');
            const email = term.toLowerCase();
            const cpfDigits = term.replace(/\D/g, '');
            const formattedCpf = cpfDigits.length === 11
                ? cpfDigits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')
                : '';
            const searches = [
                getDocs(query(usersRef, where('email', '==', email), limit(10))),
                getDocs(query(usersRef, where('name', '==', term), limit(10))),
                getDocs(query(usersRef, where('nome', '==', term), limit(10))),
                getDocs(query(usersRef, where('cpf', '==', term), limit(10))),
            ];
            if (formattedCpf && formattedCpf !== term) searches.push(getDocs(query(usersRef, where('cpf', '==', formattedCpf), limit(10))));
            if (cpfDigits && cpfDigits !== term && cpfDigits !== formattedCpf) searches.push(getDocs(query(usersRef, where('cpf', '==', cpfDigits), limit(10))));

            const snapshots = await Promise.all(searches);
            const usersById = new Map();
            snapshots.forEach(snapshot => snapshot.docs.forEach(item => {
                usersById.set(item.id, { uid: item.id, ...item.data() });
            }));
            const fetchedData = Array.from(usersById.values())
                .sort((a, b) => (a.name || a.nome || '').localeCompare(b.name || b.nome || ''));

            setUsers(fetchedData);
            setLastDoc(null);
            setIsLastPage(true);
        } catch (error) {
            setSearchError(error?.code === 'permission-denied'
                ? 'Seu usuário não tem permissão para consultar usuários.'
                : 'Não foi possível buscar este usuário.');
            setUsers([]);
        } finally {
            setLoading(false);
        }
    }, [searchTerm]);

    useEffect(() => {
        if (!isAuthReady) return;
        setLoading(false);
    }, [isAuthReady]);

    const handleSearch = (event) => {
        event?.preventDefault();
        setCurrentPage(1);
        setCursors([null]);
        fetchUsers();
    };

    const handleNextPage = () => {
        if (!lastDoc || isLastPage) return;
        setCursors(prev => [...prev, lastDoc]);
        fetchUsers(lastDoc);
        setCurrentPage(prev => prev + 1);
    };

    const handlePrevPage = () => {
        if (currentPage <= 1) return;
        const newHistory = cursors.slice(0, -1);
        fetchUsers();
        setCursors(newHistory);
        setCurrentPage(prev => prev - 1);
    };

    const handleOpenModal = (user) => setSelectedUser(user);
    const handleCloseModal = () => setSelectedUser(null);

    // Função auxiliar para enviar notificação (mantida como estava)
    const sendNotification = useCallback(async (userData) => {
        if (!userData.uid || !userData.email) {
            console.log("Dados do usuário incompletos, notificação não enviada.");
            return;
        }

        const cityName = config.cityCollection.charAt(0).toUpperCase() + config.cityCollection.slice(1);
        const notificationTitle = `Seu perfil de usuário foi atualizado.`;
        const notificationDescription = `Suas permissões ou dados foram atualizados no Portal de Serviços da Câmara Municipal de ${cityName}.`;

        // 1. Salva a notificação no app
        const notificacoesRef = collection(firestore, 'notifications');
        await addDoc(notificacoesRef, {
            isRead: false,
            protocolo: userData.uid,
            targetUserId: userData.uid,
            timestamp: serverTimestamp(),
            tituloNotification: notificationTitle,
            descricaoNotification: notificationDescription,
            userEmail: userData.email,
            userId: userData.uid
        });

        // 2. Adiciona a um nó 'mail' para ser processado por um serviço de e-mail
        const mailRef = collection(firestore, 'mail');
        await addDoc(mailRef, {
            to: userData.email,
            message: {
                subject: notificationTitle,
                html: `<p>${notificationTitle}</p><p>${notificationDescription}</p>`,
            },
        });
    }, []);

    const handleSaveUser = async (userId, updatedData, selectedVereador) => {
        const userRef = doc(firestore, 'users', userId);
        try {
            if (updatedData.tipo === 'Vereador' && !updatedData.vereadorPublicoId) throw new Error('VINCULO_VEREADOR');
            if (updatedData.tipo === 'Assessor' && !updatedData.gabineteId) throw new Error('VINCULO_ASSESSOR');
            const isExternalVereador = updatedData.tipo === 'Vereador' && (selectedVereador?.source === 'legislativeApi' || updatedData.vereadorSource === 'legislativeApi');
            const profileData = updatedData.tipo === 'Vereador' ? {
                ...updatedData,
                vereadorSource: isExternalVereador ? 'legislativeApi' : 'firebase',
                vereadorExternoId: isExternalVereador ? updatedData.vereadorPublicoId : '',
            } : updatedData;
            const batch = writeBatch(firestore);
            batch.update(userRef, profileData);
            const previousVereadorId = selectedUser?.vereadorPublicoId || selectedUser?.vereadorExternoId;
            if (selectedUser?.tipo === 'Vereador' && updatedData.tipo !== 'Vereador' && previousVereadorId && selectedUser.vereadorSource !== 'legislativeApi') {
                batch.update(doc(firestore, 'vereadores', previousVereadorId), { userId: '', emailUsuario: '', atualizadoEm: serverTimestamp() });
            }
            if (updatedData.tipo === 'Vereador' && !isExternalVereador) {
                if (previousVereadorId && previousVereadorId !== updatedData.vereadorPublicoId) {
                    batch.update(doc(firestore, 'vereadores', previousVereadorId), { userId: '', emailUsuario: '', atualizadoEm: serverTimestamp() });
                }
                batch.update(doc(firestore, 'vereadores', updatedData.vereadorPublicoId), { userId, emailUsuario: updatedData.email, atualizadoEm: serverTimestamp() });
            }
            if (updatedData.tipo === 'Assessor') batch.set(doc(firestore, 'gabinetes-equipe', `${updatedData.gabineteId}_${userId}`), { gabineteId: updatedData.gabineteId, vereadorId: updatedData.gabineteId, userId, email: updatedData.email, nome: updatedData.name || updatedData.email, nivelAcesso: updatedData.nivelAcessoGabinete || 'operacional', ativo: true, criadoEm: serverTimestamp() }, { merge: true });
            await batch.commit();
            // A alteração de perfil não deve ser considerada falha caso a
            // coleção opcional de notificações esteja temporariamente bloqueada.
            try {
                await sendNotification({ uid: userId, email: updatedData.email });
            } catch (notificationError) {
                console.warn('Usuário atualizado, mas a notificação não foi registrada:', notificationError);
            }
            alert('Usuário atualizado com sucesso!');
            handleCloseModal();
            fetchUsers(null, hasActiveFilters); // Atualiza a lista
        } catch (error) {
            alert(error.message === 'VINCULO_VEREADOR' ? 'Selecione o cadastro público correspondente ao vereador.' : error.message === 'VINCULO_ASSESSOR' ? 'Selecione o gabinete ao qual o assessor pertence.' : error?.code === 'permission-denied'
                ? 'Seu perfil não tem permissão para alterar este usuário. Publique as regras atualizadas e entre novamente.'
                : 'Falha ao atualizar o usuário.');
            console.error("Erro ao salvar usuário:", error);
        }
    };

    const handleOpenEmailModal = () => setShowEmailModal(true);
    const handleCloseEmailModal = () => setShowEmailModal(false);

    const loadUserReport = async () => {
        if (!reportStartDate || !reportEndDate || reportEndDate < reportStartDate) {
            setReportError('Informe um período válido para gerar o relatório.');
            return;
        }
        setReportLoading(true);
        setReportError('');
        try {
            const start = new Date(`${reportStartDate}T00:00:00`);
            const endExclusive = new Date(`${reportEndDate}T00:00:00`);
            endExclusive.setDate(endExclusive.getDate() + 1);
            const snapshot = await getDocs(query(
                collection(firestore, 'users'),
                where('createdAt', '>=', start),
                where('createdAt', '<', endExclusive),
            ));
            const rows = snapshot.docs
                .map(item => ({ uid: item.id, ...item.data() }))
                .filter(item => reportTipo === 'Todos' || (item.tipo || 'Cidadão') === reportTipo)
                .sort((a, b) => {
                    const dateA = a.createdAt?.toDate?.() || new Date(a.createdAt || 0);
                    const dateB = b.createdAt?.toDate?.() || new Date(b.createdAt || 0);
                    return dateA - dateB;
                });
            setReportRows(rows);
        } catch (error) {
            console.error('Erro ao gerar relatório de usuários:', error);
            setReportError(error?.code === 'permission-denied'
                ? 'Seu perfil não tem permissão para consultar os cadastros.'
                : 'Não foi possível gerar o relatório de usuários.');
            setReportRows([]);
        } finally {
            setReportLoading(false);
        }
    };

    const generateUserReport = () => {
        const displayDate = value => new Date(`${value}T12:00:00`).toLocaleDateString('pt-BR');
        const period = `Período de ${displayDate(reportStartDate)} a ${displayDate(reportEndDate)}`;
        const typeCounts = reportRows.reduce((counts, user) => {
            const type = user.tipo || 'Cidadão';
            counts[type] = (counts[type] || 0) + 1;
            return counts;
        }, {});
        const typeSummary = Object.entries(typeCounts)
            .map(([type, count]) => `${type}: ${count}`)
            .join(' · ') || 'Nenhum cadastro no período';

        printTableReport({
            title: 'Relatório de Cadastros de Usuários',
            subtitle: `${period} | ${reportTipo === 'Todos' ? 'Todos os tipos' : reportTipo} | Total: ${reportRows.length} usuários. ${typeSummary}`,
            columns: [
                { label: '#', width: '5%', render: (_, index) => index + 1 },
                { label: 'Data de cadastro', width: '15%', render: item => item.createdAt?.toDate?.().toLocaleDateString('pt-BR') || new Date(item.createdAt).toLocaleDateString('pt-BR') },
                { label: 'Nome', width: '25%', render: item => item.name || item.nome || 'Não informado' },
                { label: 'E-mail', width: '25%', render: item => item.email || 'Não informado' },
                { label: 'Tipo de usuário', width: '15%', render: item => item.tipo || 'Cidadão' },
                { label: 'Cidade / UF', width: '15%', render: item => [item.city, item.state].filter(Boolean).join(' / ') || 'Não informada' },
            ],
            rows: reportRows,
        });
    };

    const handleSendEmailBatch = async (subject, body) => {
        const usersToSend = filteredUsers.slice(currentBatchStartIndex, currentBatchStartIndex + BATCH_SIZE);

        if (usersToSend.length === 0) {
            alert('Todos os usuários já receberam o e-mail ou não há mais usuários para enviar.');
            handleCloseEmailModal();
            setCurrentBatchStartIndex(0); // Reset for future mass emails
            return;
        }

        const confirmMessage = `Tem certeza que deseja enviar este e-mail para ${usersToSend.length} usuários (do total de ${filteredUsers.length})?`;
        if (!window.confirm(confirmMessage)) {
            return;
        }

        setLoading(true); // Usar o loading principal para desabilitar o botão de abrir o modal
        try {
            const mailRef = collection(firestore, 'mail');
            const sendPromises = usersToSend.map(user => {
                if (user.email) {
                    return addDoc(mailRef, {
                        to: user.email,
                        message: {
                            subject: subject,
                            html: `<p>${body}</p>`,
                        },
                    });
                }
                return Promise.resolve(); // Resolve para usuários sem e-mail
            });
            await Promise.all(sendPromises);

            const nextStartIndex = currentBatchStartIndex + BATCH_SIZE;
            setCurrentBatchStartIndex(nextStartIndex);

            if (nextStartIndex >= filteredUsers.length) {
                alert(`Lote enviado com sucesso! Todos os ${filteredUsers.length} usuários receberam o e-mail.`);
                handleCloseEmailModal();
                setCurrentBatchStartIndex(0); // Reset for future mass emails
            } else {
                alert(`Lote de ${usersToSend.length} e-mails enviado com sucesso! Próximo lote: usuários ${nextStartIndex + 1} a ${Math.min(nextStartIndex + BATCH_SIZE, filteredUsers.length)}.`);
            }
        } catch (error) {
            alert('Erro ao enviar e-mails em massa.');
            console.error('Erro ao enviar e-mails em massa:', error);
        } finally {
            setLoading(false);
        }
    };

    const clearFilters = () => {
        setSearchTerm('');
        setFilterTipo('Todos');
        setFilterCpf('');
        setFilterPhone('');
        setFilterCity('');
        setFilterState('');
        setCurrentPage(1);
        setCursors([null]);
        setUsers([]);
        setSearchError('');
    };

    const filteredUsers = users.filter(user =>
    {
        const searchLower = searchTerm.toLowerCase();
        const cpfLower = filterCpf.toLowerCase();
        const phoneLower = filterPhone.toLowerCase();
        const cityLower = filterCity.toLowerCase();
        const stateLower = filterState.toLowerCase();
        const searchable = [
            user.name,
            user.email,
            user.cpf,
            user.telefone,
            user.phone,
            user.tipo,
            user.city,
            user.state,
            user.neighborhood,
            user.address,
        ].filter(Boolean).join(' ').toLowerCase();

        const matchesSearch = !searchLower || searchable.includes(searchLower);
        const matchesCpf = !cpfLower || String(user.cpf || '').toLowerCase().includes(cpfLower);
        const matchesPhone = !phoneLower || String(user.telefone || user.phone || '').toLowerCase().includes(phoneLower);
        const matchesCity = !cityLower || String(user.city || '').toLowerCase().includes(cityLower);
        const matchesState = !stateLower || String(user.state || '').toLowerCase().includes(stateLower);

        return matchesSearch && matchesCpf && matchesPhone && matchesCity && matchesState;
    }
    );

    const tiposList = ['Todos', 'Admin', 'Vereador', 'Assessor', 'Juridico', 'Procuradoria', 'Procon', 'Ouvidoria', 'Balcão', 'Microempreendedor', 'Recepção', 'Cidadão'];

    if (!isAuthReady) {
        return <div className="loading-screen">Carregando...</div>;
    }

    return (
        <div className="dashboard-layout">
            <AdminSidebar />
            <div className="dashboard-content" style={{ padding: '40px' }}>
                <header className="page-header-container">
                    <div className="header-title-section">
                        <h1>Gerenciamento de Usuários</h1>
                        <p>Para localizar e editar um usuário, pesquise pelo e-mail, nome completo ou CPF.</p>
                        <button onClick={handleSearch} className="btn-secondary" disabled={loading || !searchTerm.trim()} style={{ marginTop: '8px', fontSize: '0.85rem' }}>
                            ↻ Atualizar busca
                        </button>
                    </div>
                    <div className="page-actions-bar" style={{ justifyContent: 'flex-end', padding: 0 }}>
                        <button onClick={() => { setReportRows([]); setReportError(''); setShowUserReportModal(true); }} className="btn-secondary" disabled={loading} style={{ marginTop: '8px' }}>
                            <LiaPrintSolid style={{ marginRight: '8px' }} /> Relatório de cadastros
                        </button>
                        <button onClick={handleOpenEmailModal} className="btn-primary" disabled={loading} style={{ marginTop: '8px', marginLeft: '10px' }}>
                            <LiaEnvelopeSolid style={{ marginRight: '8px' }} /> Enviar E-mail para Todos
                        </button>
                    </div>
                    <div className="user-profile">
                        <div className="user-text">
                            <p className="user-name-display">{auth.currentUser?.email || 'Admin'}</p>
                            <p className="user-type-display">Administrador</p>
                        </div>
                        <div className="user-avatar"></div>
                    </div>
                </header>

                <div className="data-card">
                    <div className="card-header">
                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap', width: '100%' }}>
                            <div className="users-search-field">
                                <LiaSearchSolid style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#888' }} size={20} />
                                <form onSubmit={handleSearch} className="users-search-form"><input
                                    type="text"
                                    placeholder="Informe e-mail, nome completo ou CPF"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="form-input"
                                    style={{ paddingLeft: '42px', margin: 0 }}
                                /><button type="submit" className="btn-primary" disabled={loading}>Buscar</button></form>
                            </div>

                            <button
                                onClick={() => setShowFilters(!showFilters)}
                                className={showFilters ? 'btn-primary' : 'btn-secondary'}
                                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                            >
                                <LiaFilterSolid size={18} />
                                Filtros {hasActiveFilters && <span className="filter-badge">!</span>}
                            </button>

                            {hasActiveFilters && (
                                <button onClick={clearFilters} className="btn-secondary">
                                    Limpar filtros
                                </button>
                            )}
                            
                            <span style={{ marginLeft: 'auto', fontSize: '0.85rem', color: '#6b7280' }}>
                                Página {currentPage}
                            </span>
                        </div>
                    </div>

                    {showFilters && (
                        <div style={{ 
                            display: 'grid', 
                            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
                            gap: '16px', 
                            padding: '20px', 
                            backgroundColor: '#f9fafb',
                            borderBottom: '1px solid #e5e7eb'
                        }}>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label>Tipo de Usuário</label>
                                <select
                                    value={filterTipo}
                                    onChange={(e) => {
                                        setFilterTipo(e.target.value);
                                        setCurrentPage(1);
                                        setCursors([null]);
                                    }}
                                    className="form-input"
                                    style={{ margin: 0 }}
                                >
                                    {tiposList.map(t => <option key={t} value={t}>{t}</option>)}
                                </select>
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label>CPF</label>
                                <input
                                    value={filterCpf}
                                    onChange={(e) => setFilterCpf(e.target.value)}
                                    className="form-input"
                                    placeholder="Buscar por CPF"
                                    style={{ margin: 0 }}
                                />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label>Telefone</label>
                                <input
                                    value={filterPhone}
                                    onChange={(e) => setFilterPhone(e.target.value)}
                                    className="form-input"
                                    placeholder="Buscar por telefone"
                                    style={{ margin: 0 }}
                                />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label>Cidade</label>
                                <input
                                    value={filterCity}
                                    onChange={(e) => setFilterCity(e.target.value)}
                                    className="form-input"
                                    placeholder="Buscar por cidade"
                                    style={{ margin: 0 }}
                                />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label>Estado</label>
                                <input
                                    value={filterState}
                                    onChange={(e) => setFilterState(e.target.value)}
                                    className="form-input"
                                    placeholder="UF ou estado"
                                    style={{ margin: 0 }}
                                />
                            </div>
                        </div>
                    )}

                    {searchError && <p role="alert" style={{ color: '#b42318' }}>{searchError}</p>}
                    {loading && <p>Buscando usuário...</p>}
                    {!loading && !searchTerm.trim() && <p>Informe o e-mail, nome completo ou CPF do usuário e toque em Buscar.</p>}
                    {!loading && searchTerm.trim() && filteredUsers.length === 0 && <p>Nenhum usuário encontrado.</p>}

                    <ul className="data-list">
                        {filteredUsers.map(user => (
                            <li key={user.uid} className="data-list-item" onClick={() => handleOpenModal(user)}>
                                <div className="item-main-info">
                                    <strong>{user.name || 'Nome não informado'}</strong>
                                    <span>{user.email}</span>
                                </div>
                                <div className="item-status">
                                    <span className={`status-badge status-${user.tipo?.toLowerCase() || 'cidadao'}`}>
                                        {user.tipo || 'Cidadão'}
                                    </span>
                                    <LiaUserEditSolid size={20} style={{ marginLeft: '15px', color: '#6b7280' }} />
                                </div>
                            </li>
                        ))}
                    </ul>

                    {!loading && users.length > 0 && !hasActiveFilters && (
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '24px', paddingBottom: '20px' }}>
                            <button
                                onClick={() => { setCurrentPage(1); setCursors([null]); fetchUsers(null); }}
                                disabled={currentPage === 1}
                                className="btn-secondary"
                                style={{ padding: '6px 14px', opacity: currentPage === 1 ? 0.4 : 1 }}
                            >
                                ⇤ Início
                            </button>
                            <button onClick={handlePrevPage} disabled={currentPage === 1} className="btn-secondary">
                                Anterior
                            </button>
                            <button onClick={handleNextPage} disabled={isLastPage} className="btn-primary">
                                Próxima Página ➔
                            </button>
                        </div>
                    )}
                </div>

                <UserEditModal
                    user={selectedUser}
                    onClose={handleCloseModal}
                    onSave={handleSaveUser}
                />

                {showEmailModal && <SendEmailModal
                    onClose={handleCloseEmailModal}
                    onSend={handleSendEmailBatch}
                    loading={loading} // Use o loading principal para desabilitar o botão de envio enquanto a requisição está em andamento
                    currentBatchStartIndex={currentBatchStartIndex}
                    totalUsers={filteredUsers.length}
                    batchSize={BATCH_SIZE}
                />}

                {showUserReportModal && <div className="modal-overlay" onClick={() => setShowUserReportModal(false)}>
                    <div className="modal-content" role="dialog" aria-modal="true" aria-labelledby="user-report-title" onClick={event => event.stopPropagation()} style={{ maxWidth: '760px', width: '92%' }}>
                        <div className="modal-header">
                            <div><h3 id="user-report-title">Relatório de cadastros de usuários</h3><p>Filtre o período de criação e, se desejar, o tipo de usuário.</p></div>
                            <button onClick={() => setShowUserReportModal(false)} className="modal-close-btn" aria-label="Fechar"><LiaTimesSolid /></button>
                        </div>
                        <div className="modal-body">
                            <div className="data-sections-grid">
                                <label className="form-group">Data inicial<input className="form-input" type="date" value={reportStartDate} max={reportEndDate || undefined} onChange={event => setReportStartDate(event.target.value)} /></label>
                                <label className="form-group">Data final<input className="form-input" type="date" value={reportEndDate} min={reportStartDate || undefined} onChange={event => setReportEndDate(event.target.value)} /></label>
                                <label className="form-group">Tipo de usuário<select className="form-input" value={reportTipo} onChange={event => setReportTipo(event.target.value)}>{tiposList.map(type => <option key={type} value={type}>{type}</option>)}</select></label>
                            </div>
                            {reportError && <p role="alert" style={{ color: '#b42318' }}>{reportError}</p>}
                            {reportRows.length > 0 && <div className="counter-report-preview"><span>Cadastros encontrados no período</span><strong>{reportRows.length}</strong></div>}
                            {reportRows.length === 0 && !reportLoading && <p>Selecione o período e carregue os cadastros para visualizar o total.</p>}
                            <div className="form-actions" style={{ justifyContent: 'flex-end', gap: '10px' }}>
                                <button className="btn-secondary" onClick={() => setShowUserReportModal(false)}>Fechar</button>
                                <button className="btn-secondary" disabled={reportLoading || !reportStartDate || !reportEndDate || reportEndDate < reportStartDate} onClick={loadUserReport}>{reportLoading ? 'Carregando...' : 'Carregar total'}</button>
                                <button className="btn-primary" disabled={!reportRows.length} onClick={generateUserReport}><LiaPrintSolid /> Imprimir / Salvar PDF</button>
                            </div>
                        </div>
                    </div>
                </div>}
            </div>
        </div>
    );
};

export default AdminUsersDashboard;
