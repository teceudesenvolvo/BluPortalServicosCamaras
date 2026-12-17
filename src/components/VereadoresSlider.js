import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Splide, SplideSlide } from '@splidejs/react-splide';
import { collection, getDocs, query, orderBy } from "../services/firebaseApi.js";
import { firestore } from "../services/firebaseApi.js";
import { LiaArrowRightSolid, LiaUser, LiaUsersSolid } from 'react-icons/lia';
import { useSystemControl } from '../contexts/SystemControlContext';
import { fetchLegislativeCouncilors } from '../utils/legislativeCouncilors';
import { fetchExternalTargetRecords } from '../utils/externalApiAdapter';

// Componente: Card do Vereador (agora parte deste módulo)
const VereadorCard = ({ nome, nomeParlamentar, foto, onClick }) => (
    <div className="vereador-card" role="link" tabIndex={0} onClick={onClick} onKeyDown={event => event.key === 'Enter' && onClick()} style={{ cursor: 'pointer' }}>
        <div className="vereador-foto-container">
            {foto ? (
                <img src={foto} alt={`Foto de ${nome}`} className="vereador-foto" />
            ) : (
                <div className="vereador-foto-placeholder"><LiaUser size={40} /></div>
            )}
        </div>
        <div className="vereador-info">
            <span className="vereador-kicker">Mandato legislativo</span>
            <h4 className="vereador-nome">{nome}</h4>
            <p className="vereador-titulo">{nomeParlamentar || 'Vereador(a)'}</p>
        </div>
        <span className="vereador-card-mark" aria-hidden="true">
            <LiaArrowRightSolid />
        </span>
    </div>
);

// Função para garantir que o avatar seja uma Data URL válida
const getAvatarSrc = (src) => {
    if (!src) return null;
    if (src.startsWith('http')) return src;
    if (src.startsWith('data:image')) return src;
    // Assume um formato padrão se o prefixo estiver faltando
    return `data:image/jpeg;base64,${src}`;
};

// Componente: Slider dos Vereadores
const VereadoresSlider = () => {
    const navigate = useNavigate();
    const { settings } = useSystemControl();
    const [vereadores, setVereadores] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchVereadores = async () => {
            setLoading(true);
            setError(null);

            try {
                const external = await fetchExternalTargetRecords(settings.externalApis, 'vereadores');
                if (external?.length) {
                    setVereadores(external.map((item, index) => ({
                        ...item,
                        id: item.id || `external-${index}`,
                        name: item.name || item.nome || item.nomeParlamentar || '',
                        cargo: item.cargo || item.nomeParlamentar || item.tipo || 'Vereador(a)',
                        avatarUrl: item.avatarUrl || item.foto || item.photo || '',
                    })).filter(item => item.name));
                    return;
                }
                const externalCouncilors = await fetchLegislativeCouncilors(settings);
                if (externalCouncilors) {
                    setVereadores(externalCouncilors);
                    return;
                }
                const vereadoresRef = collection(firestore, 'vereadores');
                const q = query(vereadoresRef, orderBy('name', 'asc'));
                const snapshot = await getDocs(q);
                
                if (!snapshot.empty) {
                    const list = snapshot.docs.map(docSnap => ({
                        id: docSnap.id,
                        ...docSnap.data()
                    }));
                    setVereadores(list);
                } else {
                    setVereadores([]); // Nenhum vereador encontrado
                }
            } catch (err) {
                console.warn('Falha ao ler a API legislativa; usando o cadastro interno.', err);
                try {
                    const snapshot = await getDocs(query(collection(firestore, 'vereadores'), orderBy('name', 'asc')));
                    setVereadores(snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() })));
                } catch (fallbackError) {
                    setError('Falha ao carregar os dados dos vereadores.');
                    console.error('Erro ao buscar vereadores:', fallbackError);
                }
            } finally {
                setLoading(false);
            }
        };

        fetchVereadores();
    }, [settings]);

    if (loading) {
        return <div className="loading-text">Carregando vereadores...</div>;
    }

    if (error) {
        return <div className="error-text">{error}</div>;
    }

    const splideOptions = {
        type: 'slide',
        perPage: 3,
        gap: '1rem',
        padding: { left: '0.25rem', right: '0.25rem' },
        arrows: true,
        pagination: false,
        drag: true,
        speed: 650,
        breakpoints: {
            1180: { perPage: 3 },
            980: { perPage: 2 },
            768: { perPage: 2, gap: '1rem' },
            480: { perPage: 1 },
        },
    };

    return (
        <div className="vereadores-section">
            <div className="vereadores-section-header">
                <span className="vereadores-eyebrow">
                    <LiaUsersSolid />
                    Legislativo municipal
                </span>
                <h3 className="section-title">Nossos Vereadores</h3>
                <p>Conheça os representantes que compõem a Câmara Municipal de Paraipaba.</p>
            </div>
            {vereadores && Array.isArray(vereadores) && vereadores.length > 0 && (
            <Splide options={splideOptions} className="vereadores-splide">  
                {vereadores.map((v, index) => (
                    <SplideSlide key={index}>
                        <VereadorCard
                            nome={v.name} // Campo 'name' do Firebase
                            nomeParlamentar={v.cargo} // Campo 'tipo' (será 'Vereador')
                            foto={getAvatarSrc(v.avatarUrl || v.avatarBase64)} // Prioriza a URL do Storage
                            onClick={() => navigate(`/vereador/${encodeURIComponent(v.id)}`)}
                        />
                    </SplideSlide>
                ))}
            </Splide>
            )}
        </div>
    );
};

export default VereadoresSlider;
