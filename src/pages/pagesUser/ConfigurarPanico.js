import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/FirebaseAuthContext';
import Sidebar from '../../components/Sidebar';
import { firestore } from "../../services/firebaseApi.js";
import { doc, getDoc, serverTimestamp, setDoc } from "../../services/firebaseApi.js";
import { useSystemControl } from '../../contexts/SystemControlContext';
import './ConfigurarPanico.css';

// Ícones
import { LiaSaveSolid, LiaArrowLeftSolid } from "react-icons/lia";

const ConfigurarPanico = () => {
    const navigate = useNavigate();
    const { currentUser } = useAuth();
    const { settings } = useSystemControl();

    const [contato, setContato] = useState({ telefone: '', email: '' });
    const [inviteQueuedFor, setInviteQueuedFor] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [loggedInUserData, setLoggedInUserData] = useState(null);

    // Busca configuração existente
    const fetchConfig = useCallback(async () => {
        if (!currentUser) return;
        setLoading(true);
        try {
            const configRef = doc(firestore, 'procuradoria-mulher-btn-panico', currentUser.uid);
            const snapshot = await getDoc(configRef);
            if (snapshot.exists()) {
                const data = snapshot.data();
                setContato({
                    telefone: data.telefone || '',
                    email: data.email || ''
                });
                setInviteQueuedFor(String(data.conviteEmailEnviadoPara || '').trim().toLowerCase());
            }
        } catch (err) {
            setError("Erro ao carregar configuração existente.");
        } finally {
            setLoading(false);
        }
    }, [currentUser]);

    // Busca perfil do usuário
    const fetchUserProfile = useCallback(async () => {
        if (!currentUser) return;
        try {
            const userRef = doc(firestore, 'users', currentUser.uid);
            const snapshot = await getDoc(userRef);
            if (snapshot.exists()) {
                setLoggedInUserData(snapshot.data());
            }
        } catch (error) {
            console.error("Erro ao buscar perfil do usuário:", error);
        }
    }, [currentUser]);

    useEffect(() => {
        if (!currentUser) {
            navigate('/login');
        } else {
            fetchUserProfile();
            fetchConfig();
        }
    }, [currentUser, navigate, fetchUserProfile, fetchConfig]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setContato(prev => ({ ...prev, [name]: value }));
    };

    const escapeHtml = (value) => String(value || '').replace(/[&<>"']/g, character => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);

    const buildContactInvitation = (email) => {
        const integrations = settings.integrations || {};
        const tenantName = settings.tenant?.name || settings.tenant?.shortName || 'Câmara Municipal';
        const inviterName = loggedInUserData?.name || loggedInUserData?.nome || currentUser?.displayName || 'uma pessoa';
        const safeUrl = value => {
            try {
                const parsed = new URL(value, window.location.origin);
                return parsed.protocol === 'https:' || parsed.origin === window.location.origin ? parsed.href : '';
            } catch {
                return '';
            }
        };
        const appUrl = safeUrl(integrations.appDownloadUrl) || `${window.location.origin}/download-app`;
        const androidUrl = safeUrl(integrations.androidStoreUrl);
        const iosUrl = safeUrl(integrations.iosStoreUrl);
        const linkButton = (url, label, color) => url
            ? `<a href="${escapeHtml(url)}" style="display:inline-block;margin:6px 8px 6px 0;padding:12px 18px;border-radius:8px;background:${color};color:#fff;text-decoration:none;font-weight:700">${label}</a>`
            : '';
        const subject = `Convite para conhecer o aplicativo da ${tenantName}`;
        const text = `Olá! ${inviterName} cadastrou este e-mail como contato de confiança no botão de pânico da Procuradoria da Mulher. Conheça o aplicativo oficial da ${tenantName}: ${appUrl}${iosUrl ? ` | App Store: ${iosUrl}` : ''}${androidUrl ? ` | Google Play: ${androidUrl}` : ''}`;
        const html = `
            <div style="font-family:Arial,sans-serif;color:#18324f;line-height:1.6;max-width:620px;margin:auto">
                <h2 style="color:#075da2">Convite para o aplicativo oficial</h2>
                <p>Olá!</p>
                <p><strong>${escapeHtml(inviterName)}</strong> cadastrou este e-mail como contato de confiança no botão de pânico da Procuradoria da Mulher.</p>
                <p>Conheça também o aplicativo oficial da <strong>${escapeHtml(tenantName)}</strong> para acessar serviços e informações da Câmara.</p>
                <p style="margin:22px 0">
                    ${linkButton(iosUrl, 'Baixar na App Store', '#202124')}
                    ${linkButton(androidUrl, 'Baixar no Google Play', '#16823b')}
                    ${linkButton(appUrl, 'Ver opções de download', '#075da2')}
                </p>
                <p>Se os botões não abrirem, acesse: <a href="${escapeHtml(appUrl)}">${escapeHtml(appUrl)}</a></p>
                <p>Atenciosamente,<br><strong>${escapeHtml(tenantName)}</strong></p>
            </div>`;
        return { to: email, message: { subject, html, text } };
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!currentUser) {
            setError("Você precisa estar logada para salvar.");
            return;
        }
        if (!contato.telefone) {
            setError("O campo Telefone de Confiança é obrigatório.");
            return;
        }
        const email = String(contato.email || '').trim().toLowerCase();
        if (!email) {
            setError("O e-mail do contato de confiança é obrigatório para enviar o convite do aplicativo.");
            return;
        }

        setLoading(true);
        setError('');
        setSuccess('');

        const configRef = doc(firestore, 'procuradoria-mulher-btn-panico', currentUser.uid);
        try {
            await setDoc(configRef, { ...contato, email }, { merge: true });
            setContato(current => ({ ...current, email }));
        } catch (saveError) {
            console.error("Erro ao salvar configuração:", saveError);
            setError('Não foi possível salvar o contato de confiança. Tente novamente.');
            setLoading(false);
            return;
        }

        if (email !== inviteQueuedFor) {
            try {
                const invitationId = `panic-contact-invite-${currentUser.uid}-${encodeURIComponent(email)}`;
                await setDoc(configRef, { conviteEmailSolicitado: email }, { merge: true });
                await setDoc(doc(firestore, 'mail', invitationId), {
                    ...buildContactInvitation(email),
                    emailOnly: true,
                    templateType: 'panic-trusted-contact-app-invitation',
                    userId: currentUser.uid,
                    timestamp: serverTimestamp(),
                });
                await setDoc(configRef, { conviteEmailEnviadoPara: email }, { merge: true });
                setInviteQueuedFor(email);
                setSuccess(`Contato salvo. O convite com os links do aplicativo foi colocado na fila de envio para ${email}.`);
            } catch (inviteError) {
                console.error("Erro ao enfileirar convite do aplicativo:", inviteError);
                setError('O contato foi salvo, mas não foi possível enfileirar o convite. Confira o e-mail e salve novamente para tentar outra vez.');
            }
        } else {
            setSuccess('Contato de emergência salvo. O convite já havia sido colocado na fila para este e-mail.');
        }
        setLoading(false);
    };

    return (
        <div className="dashboard-layout">
            <Sidebar onItemClick={(path) => navigate(path)} />
            <main className="dashboard-content trusted-contact-page">
                <header className="page-header-container trusted-contact-header">
                    <div className="header-title-section">
                        <h1>{settings.tenant?.name || settings.tenant?.shortName || 'Câmara Municipal'}</h1>
                        <p>Procuradoria da Mulher - Configurar Botão de Pânico</p>
                    </div>
                    <div className="user-profile">
                        <div className="user-text">
                            <p className="user-name-display">{loggedInUserData?.name || currentUser?.email}</p>
                            <p className="user-type-display">{loggedInUserData?.tipo || 'Cidadão'}</p>
                        </div>
                        <div className="user-avatar"></div>
                    </div>
                </header>

                <section className="trusted-contact-card">
                    <div className="trusted-contact-card-header">
                        <span>PROCURADORIA DA MULHER</span>
                        <h2>Contato de confiança</h2>
                        <p>Cadastre os dados de alguém que possa receber seu pedido de ajuda.</p>
                    </div>
                    <form onSubmit={handleSubmit} className="trusted-contact-form">
                        <div className="trusted-contact-fields">
                            <div className="form-group">
                                <label htmlFor="telefone">Telefone de confiança <span>*</span></label>
                                <input type="tel" id="telefone" name="telefone" value={contato.telefone} onChange={handleChange} placeholder="Ex.: (85) 99999-8888" required />
                                <small>Com DDD, para receber a mensagem de ajuda.</small>
                            </div>
                            <div className="form-group">
                                <label htmlFor="email">E-mail de confiança <span>*</span></label>
                                <input type="email" id="email" name="email" value={contato.email} onChange={handleChange} placeholder="nome@exemplo.com" required />
                                <small>Enviaremos um convite com os links para baixar o aplicativo.</small>
                            </div>
                        </div>

                        {error && <p className="error-message">{error}</p>}
                        {success && <p className="success-message">{success}</p>}

                        <div className="trusted-contact-actions">
                            <button type="button" className="btn-secondary" onClick={() => navigate('/procuradoria')}>
                                <LiaArrowLeftSolid size={18} style={{ marginRight: '8px' }} />
                                Voltar
                            </button>
                            <button type="submit" className="btn-submit" disabled={loading}>
                                <LiaSaveSolid size={18} style={{ marginRight: '8px' }} />
                                {loading ? 'Salvando e enviando convite...' : 'Salvar contato e enviar convite'}
                            </button>
                        </div>
                    </form>
                </section>
            </main>
        </div>
    );
};

export default ConfigurarPanico;
