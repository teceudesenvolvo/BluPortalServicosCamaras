import React, { useEffect, useState } from 'react';
import AdminSidebar from '../../components/AdminSidebar';
import { doc, firestore, onSnapshot, setDoc, serverTimestamp } from '../../services/firebaseApi';
import { LiaMicrophoneSolid, LiaPlusSolid, LiaSaveSolid, LiaSignalSolid, LiaTrashSolid } from 'react-icons/lia';
import '../pagesUser/RadioWeb.css';

const DAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const EMPTY_PROGRAM = { title: '', presenter: '', start: '08:00', end: '09:00', days: [1, 2, 3, 4, 5] };
const safeHttpsUrl = value => {
    try { const url = new URL(value); return url.protocol === 'https:' ? url.href : ''; } catch { return ''; }
};

export default function AdminRadioWeb() {
    const [config, setConfig] = useState({ stationName: '', azuracastBaseUrl: '', stationId: '', streamUrl: '', schedule: [] });
    const [program, setProgram] = useState(EMPTY_PROGRAM);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState('');
    const [error, setError] = useState('');
    const [activeTab, setActiveTab] = useState('station');

    useEffect(() => onSnapshot(doc(firestore, 'radio-config', 'portal'), snapshot => {
        if (snapshot.exists()) setConfig(current => ({ ...current, ...snapshot.data() }));
        setLoading(false);
    }, loadError => {
        console.error('Erro ao carregar configurações da Rádio Web:', loadError);
        setError('Não foi possível carregar as configurações da rádio.');
        setLoading(false);
    }), []);

    const saveConfig = async event => {
        event?.preventDefault?.();
        setSaving(true); setError(''); setNotice('');
        try {
            await setDoc(doc(firestore, 'radio-config', 'portal'), {
                stationName: config.stationName.trim(),
                azuracastBaseUrl: safeHttpsUrl(config.azuracastBaseUrl),
                stationId: config.stationId.trim(),
                streamUrl: safeHttpsUrl(config.streamUrl),
                schedule: config.schedule || [],
                updatedAt: serverTimestamp(),
            }, { merge: true });
            setNotice('Configurações da estação salvas.');
        } catch (saveError) {
            console.error('Erro ao salvar configurações da Rádio Web:', saveError);
            setError('Não foi possível salvar. Confira se a Rádio Web está habilitada e tente novamente.');
        } finally { setSaving(false); }
    };

    const toggleDay = day => setProgram(current => ({ ...current, days: current.days.includes(day) ? current.days.filter(item => item !== day) : [...current.days, day].sort() }));
    const addProgram = event => {
        event.preventDefault();
        if (!program.title.trim() || !program.days.length) {
            setError('Informe o nome do programa e selecione pelo menos um dia.');
            return;
        }
        if (program.start === program.end) {
            setError('O horário de início e fim não pode ser igual.');
            return;
        }
        setConfig(current => ({ ...current, schedule: [...(current.schedule || []), { ...program, id: `program-${Date.now()}` }].sort((a, b) => a.start.localeCompare(b.start)) }));
        setProgram(EMPTY_PROGRAM);
        setError(''); setNotice('Programa adicionado à grade. Salve as configurações para publicar a programação.');
    };

    const removeProgram = id => setConfig(current => ({ ...current, schedule: current.schedule.filter(item => item.id !== id) }));

    return <div className="dashboard-layout"><AdminSidebar /><main className="dashboard-content radio-web-page radio-admin-page">
        <header className="page-header-container radio-web-header"><div><span className="radio-eyebrow"><LiaMicrophoneSolid /> ESTAÇÃO E PROGRAMAÇÃO</span><h1>Rádio Web</h1><p>Configure o player público e organize a grade semanal da Câmara.</p></div></header>
        <nav className="radio-tabs" aria-label="Seções da Rádio Web" role="tablist">
            <button type="button" role="tab" aria-selected={activeTab === 'station'} onClick={() => setActiveTab('station')}><LiaMicrophoneSolid /> Estação e transmissão</button>
            <button type="button" role="tab" aria-selected={activeTab === 'schedule'} onClick={() => setActiveTab('schedule')}><LiaSignalSolid /> Programação semanal</button>
        </nav>
        {activeTab === 'station' && <form className="radio-admin-card" onSubmit={saveConfig}><div className="radio-section-heading"><div><span className="radio-eyebrow">AZURACAST</span><h2>Estação e transmissão</h2><p>Os endereços públicos aparecem no portal. Não informe aqui senhas de encoder nem chaves da API.</p></div></div>
            <div className="radio-config-grid">
                <label>Nome da estação<input value={config.stationName} onChange={event => setConfig({ ...config, stationName: event.target.value })} placeholder="Rádio Câmara" /></label>
                <label>Identificador da estação<input value={config.stationId} onChange={event => setConfig({ ...config, stationId: event.target.value })} placeholder="ID numérico ou nome curto" /></label>
                <label>Endereço do AzuraCast<input type="url" value={config.azuracastBaseUrl} onChange={event => setConfig({ ...config, azuracastBaseUrl: event.target.value })} placeholder="https://radio.exemplo.gov.br" /></label>
                <label>Endereço público do áudio<input type="url" value={config.streamUrl} onChange={event => setConfig({ ...config, streamUrl: event.target.value })} placeholder="https://radio.exemplo.gov.br/listen/radio/radio.mp3" /></label>
            </div>
            <div className="radio-obs-guide"><strong>Áudio ao vivo do OBS</strong><p>O AzuraCast recebe a transmissão como encoder/DJ e alterna entre o áudio ao vivo e o AutoDJ. Configure a conta de transmissão e as playlists no AzuraCast; no OBS, use uma saída compatível com Icecast ou um encoder dedicado. Não publique usuário/senha do encoder no portal.</p></div>
            {error && <p className="radio-feedback error">{error}</p>}{notice && <p className="radio-feedback success">{notice}</p>}
            <button className="radio-primary-button" disabled={saving || loading}><LiaSaveSolid />{saving ? 'Salvando…' : 'Salvar estação'}</button>
        </form>}
        {activeTab === 'schedule' && <section className="radio-admin-card"><div className="radio-section-heading"><div><span className="radio-eyebrow">GRADE PÚBLICA</span><h2>Programação semanal</h2><p>Cadastre os programas e faixas de horário que serão exibidos na página da rádio.</p></div></div>
            <form className="radio-program-form" onSubmit={addProgram}><label>Nome do programa<input value={program.title} onChange={event => setProgram({ ...program, title: event.target.value })} placeholder="Ex.: Jornal da Câmara" required /></label><label>Apresentação<input value={program.presenter} onChange={event => setProgram({ ...program, presenter: event.target.value })} placeholder="Ex.: Equipe de Comunicação" /></label><div className="radio-time-fields"><label>Início<input type="time" value={program.start} onChange={event => setProgram({ ...program, start: event.target.value })} required /></label><label>Fim<input type="time" value={program.end} onChange={event => setProgram({ ...program, end: event.target.value })} required /></label></div><fieldset><legend>Dias da semana</legend><div className="radio-day-picker">{DAYS.map((day, index) => <label key={day} className={program.days.includes(index) ? 'selected' : ''}><input type="checkbox" checked={program.days.includes(index)} onChange={() => toggleDay(index)} />{day}</label>)}</div></fieldset><button className="radio-secondary-button" type="submit"><LiaPlusSolid /> Adicionar programa</button></form>
            <div className="radio-admin-schedule">{(config.schedule || []).length ? config.schedule.map(item => <article key={item.id}><div><strong>{item.start}–{item.end} · {item.title}</strong><span>{(item.days || []).map(day => DAYS[day]).join(' · ')}{item.presenter ? ` · ${item.presenter}` : ''}</span></div><button type="button" aria-label={`Remover ${item.title}`} onClick={() => removeProgram(item.id)}><LiaTrashSolid /></button></article>) : <p>A grade ainda está vazia.</p>}</div>
            <div className="radio-obs-guide"><strong>Automação da programação</strong><p>Esta grade é exibida no portal. A programação sonora do AutoDJ continua sendo definida pelas playlists e horários da estação AzuraCast; crie lá as playlists correspondentes para que a grade também controle o áudio. A API de cada instalação documenta as operações disponíveis para a versão instalada.</p></div>
            <button className="radio-primary-button" onClick={() => saveConfig()} disabled={saving || loading}><LiaSaveSolid />{saving ? 'Salvando…' : 'Salvar e publicar grade'}</button>
        </section>}
    </main></div>;
}
