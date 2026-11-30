import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import { doc, firestore, onSnapshot } from '../../services/firebaseApi';
import { useSystemControl } from '../../contexts/SystemControlContext';
import { LiaMicrophoneSolid, LiaPlaySolid, LiaSignalSolid } from 'react-icons/lia';
import './RadioWeb.css';

const WEEK = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];

function currentProgram(schedule) {
    const now = new Date();
    const minute = now.getHours() * 60 + now.getMinutes();
    return schedule.find(item => {
        if (!Array.isArray(item.days) || !item.days.includes(now.getDay())) return false;
        const [startHour, startMinute] = String(item.start || '00:00').split(':').map(Number);
        const [endHour, endMinute] = String(item.end || '00:00').split(':').map(Number);
        const start = startHour * 60 + startMinute;
        const end = endHour * 60 + endMinute;
        return end > start ? minute >= start && minute < end : minute >= start || minute < end;
    }) || null;
}

export default function RadioWeb() {
    const navigate = useNavigate();
    const { settings } = useSystemControl();
    const [config, setConfig] = useState(null);
    const [nowPlaying, setNowPlaying] = useState(null);
    const [status, setStatus] = useState('loading');
    const [activeTab, setActiveTab] = useState('live');
    const tenantName = settings.tenant?.name || settings.tenant?.shortName || 'Rádio da Câmara';
    const schedule = useMemo(() => [...(config?.schedule || [])].sort((a, b) => (a.start || '').localeCompare(b.start || '')), [config]);
    const program = currentProgram(schedule);

    useEffect(() => onSnapshot(doc(firestore, 'radio-config', 'portal'), snapshot => {
        setConfig(snapshot.exists() ? snapshot.data() : {});
    }, error => {
        console.error('Não foi possível carregar a Rádio Web:', error);
        setConfig({});
    }), []);

    useEffect(() => {
        if (!config?.azuracastBaseUrl || !config?.stationId) {
            setStatus('not-configured');
            return undefined;
        }
        let active = true;
        const refresh = async () => {
            try {
                const base = String(config.azuracastBaseUrl).trim().replace(/\/+$/, '');
                const response = await fetch(`${base}/api/nowplaying/${encodeURIComponent(config.stationId)}`, { cache: 'no-store' });
                if (!response.ok) throw new Error(`AzuraCast respondeu ${response.status}.`);
                const data = await response.json();
                if (active) {
                    setNowPlaying(data);
                    setStatus('online');
                }
            } catch (error) {
                if (active) setStatus('offline');
            }
        };
        refresh();
        const timer = window.setInterval(refresh, 30000);
        return () => { active = false; window.clearInterval(timer); };
    }, [config?.azuracastBaseUrl, config?.stationId]);

    const song = nowPlaying?.now_playing?.song || nowPlaying?.song || {};
    const live = Boolean(nowPlaying?.live?.is_live || nowPlaying?.is_live);

    return <div className="dashboard-layout"><Sidebar onItemClick={navigate} /><main className="dashboard-content radio-web-page">
        <header className="page-header-container radio-web-header"><div><span className="radio-eyebrow"><LiaMicrophoneSolid /> TRANSMISSÃO OFICIAL</span><h1>{config?.stationName || tenantName}</h1><p>Programação e informações oficiais da Câmara Municipal.</p></div></header>
        <nav className="radio-tabs" aria-label="Seções da Rádio Web" role="tablist">
            <button type="button" role="tab" aria-selected={activeTab === 'live'} onClick={() => setActiveTab('live')}><LiaPlaySolid /> Ao vivo</button>
            <button type="button" role="tab" aria-selected={activeTab === 'schedule'} onClick={() => setActiveTab('schedule')}><LiaSignalSolid /> Programação</button>
        </nav>
        {activeTab === 'live' && <section className="radio-player-card">
            <div className="radio-player-copy"><span className={`radio-live-badge ${live ? 'is-live' : ''}`}><LiaSignalSolid /> {live ? 'AO VIVO' : status === 'online' ? 'NO AR' : status === 'loading' ? 'CONECTANDO' : 'TRANSMISSÃO INDISPONÍVEL'}</span>
                <h2>{song.title || (live ? 'Transmissão ao vivo' : program?.title || 'Rádio Web')}</h2>
                <p>{song.artist || (live ? 'Áudio recebido do encoder ao vivo' : program?.presenter || 'Acompanhe a programação da Câmara.')}</p>
                {program && <small>Programa previsto agora: {program.title}</small>}
            </div>
            {config?.streamUrl ? <audio className="radio-audio" controls preload="none" src={config.streamUrl}><track kind="captions" /></audio> : <div className="radio-stream-placeholder"><LiaPlaySolid /><span>O endereço do streaming ainda não foi configurado.</span></div>}
        </section>}
        {activeTab === 'schedule' && <section className="radio-schedule-card"><div className="radio-section-heading"><div><span className="radio-eyebrow">GRADE SEMANAL</span><h2>Programação</h2></div><span>Horário local · Fortaleza</span></div>
            {schedule.length ? <div className="radio-schedule-list">{schedule.map(item => <article key={item.id}><div className="radio-time">{item.start} <span>—</span> {item.end}</div><div className="radio-program-info"><strong>{item.title}</strong><span>{item.presenter || 'Rádio da Câmara'}</span></div><div className="radio-days">{(item.days || []).sort((a, b) => a - b).map(day => WEEK[day].slice(0, 3)).join(' · ') || 'Todos os dias'}</div></article>)}</div> : <p className="radio-empty">A programação será divulgada em breve.</p>}
        </section>}
    </main></div>;
}
