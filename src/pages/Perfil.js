import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

// Importações do Firebase
import { doc, getDoc, updateDoc } from "../services/firebaseApi.js";
import { signOut, sendPasswordResetEmail } from "../services/firebaseApi.js";
import { useAuth } from '../contexts/FirebaseAuthContext';
import { auth, firestore } from "../services/firebaseApi.js";
import Sidebar from '../components/Sidebar'; // Sidebar do Cidadão
import config from '../config'; // Importa a configuração
import AdminSidebar from '../components/AdminSidebar'; // Sidebar do Admin
import { uploadFileToStorage } from '../utils/firebaseStorageUtils'; // Novo import

// Ícones
import {
    LiaUser, LiaLongArrowAltUpSolid, LiaLockSolid, LiaEditSolid,
    LiaEnvelopeSolid, LiaPhoneSolid, LiaIdCardSolid, LiaMapMarkedAltSolid,
    LiaSaveSolid, LiaTimesSolid, LiaCameraSolid
} from "react-icons/lia";

const ESTADO_CIVIL_OPTIONS = [
    { value: 'solteiro', label: 'Solteiro(a)' },
    { value: 'casado', label: 'Casado(a)' },
    { value: 'divorciado', label: 'Divorciado(a)' },
    { value: 'viuvo', label: 'Viúvo(a)' },
    { value: 'uniao-estavel', label: 'União estável' },
];

const getBirthMonthDay = (value) => {
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return '';
    return String(value).slice(5);
};

const PROFILE_COMPLETION_FIELDS = [
    'name', 'email', 'phone', 'cpf', 'estadoCivil', 'dataNascimento', 'sexo',
    'cep', 'address', 'numero', 'complemento', 'neighborhood', 'city', 'state', 'avatar',
];

const getProfileCompletion = (profile = {}) => {
    const values = {
        ...profile,
        name: profile.name || profile.nome,
        email: profile.email,
        phone: profile.phone || profile.telefone,
        address: profile.address || profile.endereco,
        neighborhood: profile.neighborhood || profile.bairro,
        state: profile.state || profile.uf,
        avatar: profile.avatarUrl || profile.avatarBase64 || profile.avatarUri,
    };
    const completed = PROFILE_COMPLETION_FIELDS.filter((field) =>
        values[field] !== undefined && values[field] !== null && String(values[field]).trim() !== ''
    ).length;
    return Math.round((completed / PROFILE_COMPLETION_FIELDS.length) * 100);
};

const getProfileLevel = (completion) => completion >= 80
    ? { name: 'Ouro', color: '#f4bd3d' }
    : completion >= 50
        ? { name: 'Prata', color: '#c5d0dc' }
        : { name: 'Bronze', color: '#cd8b59' };

// *******************
// Componente Principal: Perfil
// *******************
const Perfil = () => {
    const navigate = useNavigate();
    const { currentUser: userAuth, loading: loadingAuth } = useAuth();

    // ESTADOS LOCAIS
    const [profileData, setProfileData] = useState(null); // Dados do Perfil
    const [editableProfileData, setEditableProfileData] = useState(null); // Dados para edição
    const [loadingProfile, setLoadingProfile] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [selectedAvatarFile, setSelectedAvatarFile] = useState(null); // Arquivo pendente pra upload
    const [error, setError] = useState(null);

    // 2. BUSCA E OBSERVAÇÃO DE DADOS DO PERFIL
    const fetchProfileData = useCallback(async () => {
        if (loadingAuth || !userAuth) {
            if (!loadingAuth && !userAuth) navigate('/login');
            return;
        }

        setLoadingProfile(true);
        setError(null);
        
        const userId = userAuth.uid;
        const userRef = doc(firestore, 'users', userId);
        
        try {
            const snapshot = await getDoc(userRef);
            
            if (snapshot.exists()) {
                // Se os dados existirem, carregue-os
                const userData = snapshot.data();
                setProfileData({
                    uid: userId,
                    name: userData.name || userAuth.displayName || 'Usuário',
                    email: userAuth.email,
                    tipo: userData.tipo || 'Cidadão',
                    ...userData // Adiciona outros campos do perfil
                });
            } else {
                // Caso contrário, use dados básicos do Auth
                setProfileData({ uid: userId, name: userAuth.displayName || 'Usuário', email: userAuth.email, tipo: 'Cidadão' });
                console.warn("Documento de perfil não encontrado no Firestore.");
            }
        } catch (error) {
            console.error("Erro ao buscar/criar dados do perfil:", error);
            setError("Erro ao carregar os dados do perfil. Verifique as permissões.");
        } finally {
            setLoadingProfile(false);
        }
    }, [userAuth, loadingAuth, navigate]);

    // Dispara a busca quando db e userAuth estiverem prontos
    useEffect(() => {
        fetchProfileData();
    }, [fetchProfileData]);


    // Funções de Ação (Apenas logs no mock)
    const handleEdit = () => { 
        setEditableProfileData({ ...profileData });
        setIsEditing(true);
    };

    const handleCancelEdit = () => {
        setIsEditing(false);
        setEditableProfileData(null);
        setSelectedAvatarFile(null);
    };

    const handleProfileChange = (e) => {
        const { name, value } = e.target;
        setEditableProfileData(prev => ({ ...prev, [name]: value }));
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setSelectedAvatarFile(file); // Guarda o arquivo original para o Storage
            
            // Só para o preview instantâneo na tela (não vai pro banco)
            const reader = new FileReader();
            reader.onloadend = () => {
                setEditableProfileData(prev => ({ ...prev, avatarBase64: reader.result }));
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSave = async () => {
        if (!userAuth) return;
        if (!editableProfileData?.estadoCivil) {
            alert("Informe seu estado civil antes de salvar o perfil.");
            return;
        }

        setLoadingProfile(true);
        const userRef = doc(firestore, 'users', userAuth.uid);
        
        try {
            let dataToSave = { ...editableProfileData };
            
            // Se tiver um novo arquivo de imagem, envia pro Storage
            if (selectedAvatarFile) {
                const uploadResult = await uploadFileToStorage(selectedAvatarFile, `${config.cityCollection}/perfil/${userAuth.uid}`);
                // Sobrecreve a chave antiga com a nova URL
                dataToSave.avatarBase64 = uploadResult.url; 
            }

            dataToSave.aniversarioMesDia = getBirthMonthDay(dataToSave.dataNascimento);

            await updateDoc(userRef, dataToSave);
            setProfileData(dataToSave); // Atualiza o estado principal
            setIsEditing(false);
            setSelectedAvatarFile(null);
            alert("Perfil atualizado com sucesso!");
        } catch (err) {
            console.error("Erro ao salvar perfil:", err);
            setError("Não foi possível salvar as alterações.");
        } finally {
            setLoadingProfile(false);
        }
    };

    const handlePasswordChange = async () => {
        if (!userAuth?.email) {
            alert("E-mail do usuário não encontrado para redefinir a senha.");
            return;
        }
        if (window.confirm("Um e-mail para redefinição de senha será enviado para " + userAuth.email + ". Deseja continuar?")) {
            try {
                await sendPasswordResetEmail(auth, userAuth.email);
                alert("E-mail enviado! Verifique sua caixa de entrada (e spam) para redefinir sua senha.");
            } catch (err) {
                console.error("Erro ao enviar e-mail de redefinição de senha:", err);
                alert("Ocorreu um erro ao tentar enviar o e-mail. Tente novamente mais tarde.");
            }
        }
    };

    const handleSignOut = async () => {
        try {
            if (window.confirm("Tem certeza que deseja sair da conta?")) {
                await signOut(auth);
                navigate('/login');
            }
        } catch (e) {
            console.error("Erro ao sair:", e);
            alert("Erro ao tentar sair da conta.");
        }
    };

    // Navegação Sidebar
    const handleNavigation = (path) => {
        navigate(path);
    };

    const profileCompletion = getProfileCompletion(profileData || {});
    const profileLevel = getProfileLevel(profileCompletion);

    const getAvatarSrc = (avatarBase64) => {
        if (!avatarBase64) return null;
        if (avatarBase64.startsWith('http')) return avatarBase64; // Já é uma URL migrada/nova!
        if (avatarBase64.startsWith('data:image')) return avatarBase64;
        return `data:image/jpeg;base64,${avatarBase64}`; // Assume um formato padrão se o prefixo estiver faltando
    };

    // *******************
    // Renderização Condicional
    // *******************

    // Renderização do Perfil
    return (
        <div className="dashboard-layout">
            {['Admin', 'Vereador', 'Juridico', 'Procuradoria', 'Procon', 'Ouvidoria', 'Balcão', 'Recepção', 'Microempreendedor'].includes(profileData?.tipo) ? (
                <AdminSidebar />
            ) : (
                <Sidebar onItemClick={handleNavigation} />
            )}
            <div className="dashboard-content profile-page-content">
                
                <header className="content-header profile-page-header">
                    <div className="header-title-section">
                        {/* Aqui pode ir a logo da Paraipaba */}
                        <span className="user-dashboard-eyebrow">Minha conta</span>
                        <h1>Câmara Municipal de Paraipaba</h1>
                        <p>Gerencie seus dados, segurança e preferências do Portal de Serviços.</p>
                    </div>
                </header>

                {loadingAuth || loadingProfile ? (
                    <div className="loading-full-screen" style={{ minHeight: '300px', background: 'transparent' }}>Carregando perfil...</div>
                ) : error || !profileData ? (
                    <div className="error-message">
                        <h1>Erro ao Carregar Perfil</h1>
                        <p>{error || "Dados de perfil não disponíveis."}</p>
                    </div>
                ) : isEditing ? (
                    // MODO DE EDIÇÃO
                    <div className="profile-container modern-profile-container editing">
                        <div className="profile-summary">
                            <div className="profile-info">
                                <div className="profile-avatar">
                                    {getAvatarSrc(editableProfileData.avatarBase64) ? (
                                        <img src={getAvatarSrc(editableProfileData.avatarBase64)} alt="Avatar" className="profile-image" />
                                    ) : (
                                        <LiaUser />
                                    )}
                                    <label htmlFor="avatar-upload" className="btn-edit-avatar"><LiaCameraSolid size={16} /> Alterar</label>
                                    <input id="avatar-upload" type="file" accept="image/*" onChange={handleImageChange} style={{ display: 'none' }} />
                                </div>
                                <div className="profile-text">
                                    <input type="text" name="name" value={editableProfileData.name || ''} onChange={handleProfileChange} className="form-input-edit" />
                                    <p>{editableProfileData.email}</p>
                                </div>
                            </div>
                        </div>
                        <div className="data-sections-grid">
                            <div className="data-card">
                                <div className="card-header"><h3>Dados Pessoais</h3></div>
                                <div className="data-item-edit"><label>Nome:</label><input type="text" name="name" value={editableProfileData.name || ''} onChange={handleProfileChange} /></div>
                                <div className="data-item-edit"><label>Telefone:</label><input type="tel" name="phone" value={editableProfileData.phone || ''} onChange={handleProfileChange} /></div>
                                <div className="data-item-edit"><label>CPF:</label><input type="text" name="cpf" value={editableProfileData.cpf || ''} onChange={handleProfileChange} /></div>
                                <div className="data-item-edit">
                                    <label>Estado Civil:</label>
                                    <select name="estadoCivil" value={editableProfileData.estadoCivil || ''} onChange={handleProfileChange} required>
                                        <option value="">Selecione...</option>
                                        {ESTADO_CIVIL_OPTIONS.map((option) => (
                                            <option key={option.value} value={option.value}>{option.label}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="data-item-edit"><label>Data de Nascimento:</label><input type="date" name="dataNascimento" value={editableProfileData.dataNascimento || ''} onChange={handleProfileChange} max={new Date().toISOString().slice(0, 10)} /></div>
                                <div className="data-item-edit"><label>Sexo:</label><input type="text" name="sexo" value={editableProfileData.sexo || ''} onChange={handleProfileChange} /></div>
                            </div>
                            <div className="data-card">
                                <div className="card-header"><h3>Endereço</h3></div>
                                <div className="data-item-edit"><label>CEP:</label><input type="text" name="cep" value={editableProfileData.cep || ''} onChange={handleProfileChange} /></div>
                                <div className="data-item-edit"><label>Endereço:</label><input type="text" name="address" value={editableProfileData.address || ''} onChange={handleProfileChange} /></div>
                                <div className="data-item-edit"><label>Número:</label><input type="text" name="numero" value={editableProfileData.numero || ''} onChange={handleProfileChange} /></div>
                                <div className="data-item-edit"><label>Complemento:</label><input type="text" name="complemento" value={editableProfileData.complemento || ''} onChange={handleProfileChange} /></div>
                                <div className="data-item-edit"><label>Bairro:</label><input type="text" name="neighborhood" value={editableProfileData.neighborhood || ''} onChange={handleProfileChange} /></div>
                                <div className="data-item-edit"><label>Cidade:</label><input type="text" name="city" value={editableProfileData.city || ''} onChange={handleProfileChange} /></div>
                                <div className="data-item-edit"><label>UF:</label><input type="text" name="state" value={editableProfileData.state || ''} onChange={handleProfileChange} /></div>
                            </div>
                        </div>
                        <div className="profile-actions">
                            <button className="btn-secondary" onClick={handleCancelEdit}><LiaTimesSolid size={18} /> Cancelar</button>
                            <button className="btn-primary" onClick={handleSave}><LiaSaveSolid size={18} /> Salvar Alterações</button>
                        </div>
                    </div>
                ) : (
                    // MODO DE VISUALIZAÇÃO
                    <div className="profile-container modern-profile-container">
                        {/* Sumário do Perfil */}
                        <div className="profile-summary">
                            <div className="profile-info">
                                <div className="profile-avatar">
                                    {getAvatarSrc(profileData.avatarBase64) ? (
                                        <img src={getAvatarSrc(profileData.avatarBase64)} alt="Avatar" className="profile-image" />
                                    ) : (
                                        <LiaUser />
                                    )}
                                </div>
                                <div className="profile-text">
                                    <h2>{profileData.name}</h2>
                                    <p>{profileData.tipo}</p>
                                    <span>{profileData.email}</span>
                                </div>
                            </div>
                            <button className="btn-edit" onClick={handleEdit}>
                                <LiaEditSolid size={18} /> Editar Perfil
                            </button>
                        </div>

                        <section aria-label="Nível da conta" style={{ margin: '14px 0', padding: '14px 16px', borderRadius: '14px', border: '1px solid #e2e8f0', background: '#f8fafc' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginBottom: '8px' }}>
                                <strong style={{ color: '#10243e', fontSize: '14px' }}>Nível {profileLevel.name}</strong>
                                <span style={{ color: '#64748b', fontSize: '13px', fontWeight: 700 }}>{profileCompletion}% preenchido</span>
                            </div>
                            <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={profileCompletion} aria-label="Completude do perfil" style={{ height: '7px', borderRadius: '999px', overflow: 'hidden', background: '#e2e8f0' }}>
                                <div style={{ width: `${profileCompletion}%`, height: '100%', borderRadius: '999px', background: profileLevel.color, transition: 'width 180ms ease' }} />
                            </div>
                            <small style={{ display: 'block', marginTop: '7px', color: '#64748b' }}>Complete seus dados para avançar de nível.</small>
                        </section>

                        <section className="profile-quick-grid">
                            <article>
                                <LiaEnvelopeSolid size={22} />
                                <span>
                                    <small>Email</small>
                                    <strong>{profileData.email || 'N/A'}</strong>
                                </span>
                            </article>
                            <article>
                                <LiaPhoneSolid size={22} />
                                <span>
                                    <small>Telefone</small>
                                    <strong>{profileData.phone || 'Não informado'}</strong>
                                </span>
                            </article>
                            <article>
                                <LiaIdCardSolid size={22} />
                                <span>
                                    <small>CPF</small>
                                    <strong>{profileData.cpf || 'Não informado'}</strong>
                                </span>
                            </article>
                            <article>
                                <LiaMapMarkedAltSolid size={22} />
                                <span>
                                    <small>Cidade</small>
                                    <strong>{profileData.city || 'Não informada'}</strong>
                                </span>
                            </article>
                        </section>

                        {/* Dados Detalhados */}
                        <div className="data-sections-grid">
                            {/* Seção Dados Pessoais */}
                            <div className="data-card">
                                <div className="card-header">
                                    <h3>Dados Pessoais</h3>
                                </div>
                                <div className="data-item"><strong>Nome:</strong><span>{profileData.name || 'N/A'}</span></div>
                                <div className="data-item"><strong>Email:</strong><span>{profileData.email || 'N/A'}</span></div>
                                <div className="data-item"><strong>Telefone:</strong><span>{profileData.phone || 'N/A'}</span></div>
                                <div className="data-item"><strong>CPF:</strong><span>{profileData.cpf || 'N/A'}</span></div>
                                <div className="data-item"><strong>Estado Civil:</strong><span>{profileData.estadoCivil || 'N/A'}</span></div>
                                <div className="data-item"><strong>Data de Nascimento:</strong><span>{profileData.dataNascimento || 'N/A'}</span></div>
                                <div className="data-item"><strong>Sexo:</strong><span>{profileData.sexo || 'N/A'}</span></div>
                            </div>

                            {/* Seção Endereço */}
                            <div className="data-card">
                                <div className="card-header">
                                    <h3>Endereço</h3>
                                </div>
                                <div className="data-item"><strong>CEP:</strong><span>{profileData.cep || 'N/A'}</span></div>
                                <div className="data-item"><strong>Endereço:</strong><span>{profileData.address || 'N/A'}</span></div>
                                <div className="data-item"><strong>Número:</strong><span>{profileData.numero || 'N/A'}</span></div>
                                <div className="data-item"><strong>Complemento:</strong><span>{profileData.complemento || 'N/A'}</span></div>
                                <div className="data-item"><strong>Bairro:</strong><span>{profileData.neighborhood || 'N/A'}</span></div>
                                <div className="data-item"><strong>Cidade:</strong><span>{profileData.city || 'N/A'}</span></div>
                                <div className="data-item"><strong>UF:</strong><span>{profileData.state || 'N/A'}</span></div>
                            </div>
                        </div>

                        {/* Ações do Perfil */}
                        <div className="profile-actions">
                            {profileData.tipo === 'Vereador' && (
                                <button className="btn-primary" onClick={() => navigate('/vereador/comunica')}>
                                    <LiaEditSolid size={18} style={{ marginRight: '8px' }} />
                                    Minhas notícias
                                </button>
                            )}
                            <button className="btn-alter-pass" onClick={handlePasswordChange}>
                                <LiaLockSolid size={18} style={{ marginRight: '8px' }} />
                                Alterar Senha
                            </button>
                            <button className="btn-danger" onClick={handleSignOut}>
                                <LiaLongArrowAltUpSolid size={18} style={{ marginRight: '8px' }} />
                                Sair da conta
                            </button>
                        </div>
                    </div>
                )}

                <footer style={{ marginTop: '50px', textAlign: 'center', fontSize: '0.8rem', color: '#9ca3af' }}>
                    Desenvolvido por Blu Tecnologias
                </footer>
            </div>
        </div>
    );
};

export default Perfil;
