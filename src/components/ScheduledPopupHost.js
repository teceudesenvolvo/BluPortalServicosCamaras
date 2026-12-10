import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { LiaTimesSolid } from 'react-icons/lia';
import { findModuleByPath } from '../config/systemModules';
import { useSystemControl } from '../contexts/SystemControlContext';
import './SystemPageCustomization.css';

const readStorage = (storage, key) => {
    try { return storage.getItem(key); } catch (_) { return null; }
};
const writeStorage = (storage, key, value) => {
    try { storage.setItem(key, value); } catch (_) { /* armazenamento opcional */ }
};
const popupIsInSchedule = (popup, now) => {
    if (popup.active === false) return false;
    const start = popup.startAt ? new Date(popup.startAt).getTime() : 0;
    const end = popup.endAt ? new Date(popup.endAt).getTime() : Infinity;
    return (!start || now >= start) && (!end || now <= end);
};

const ScheduledPopupHost = () => {
    const location = useLocation();
    const { settings, loading } = useSystemControl();
    const [popup, setPopup] = useState(null);
    const [scheduleTick, setScheduleTick] = useState(0);
    const dismissedAlwaysRef = useRef(new Set());
    const previousPathRef = useRef(location.pathname);
    const routeModuleId = useMemo(() => findModuleByPath(location.pathname)?.id || '', [location.pathname]);

    useEffect(() => {
        if (loading) return;
        const timer = window.setTimeout(() => setScheduleTick(value => value + 1), 30000);
        const path = location.pathname;
        if (previousPathRef.current !== path) {
            dismissedAlwaysRef.current = new Set();
            previousPathRef.current = path;
        }
        const isAdminPage = path === '/admin' || path.startsWith('/admin-') || path.startsWith('/admin/') || path.startsWith('/system-control') || path.startsWith('/controle-sistema');
        if (isAdminPage) { setPopup(null); return () => window.clearTimeout(timer); }

        const now = Date.now();
        const activePopups = (settings.popups || []).filter(item => popupIsInSchedule(item, now));
        const matchesPage = item => !item.targetModuleId || item.targetModuleId === 'all' || item.targetModuleId === routeModuleId;
        const selected = activePopups.find(item => {
            if (!matchesPage(item)) return false;
            const frequency = item.frequency || 'once';
            if (frequency === 'first_access') return readStorage(window.localStorage, `system-popups-first-access-${item.targetModuleId || 'all'}`) !== 'shown';
            if (frequency === 'always') return !dismissedAlwaysRef.current.has(`${item.id}:${path}`);
            return readStorage(window.localStorage, `system-popup-once-${item.id}`) !== 'shown';
        }) || null;
        setPopup(selected);
        if (readStorage(window.localStorage, 'system-popups-first-access-all') !== 'shown') {
            writeStorage(window.localStorage, 'system-popups-first-access-all', 'shown');
        }
        if (routeModuleId && selected?.frequency === 'first_access' && selected.targetModuleId === routeModuleId) {
            const firstAccessKey = `system-popups-first-access-${routeModuleId}`;
            if (readStorage(window.localStorage, firstAccessKey) !== 'shown') writeStorage(window.localStorage, firstAccessKey, 'shown');
        }
        return () => window.clearTimeout(timer);
    }, [loading, location.pathname, routeModuleId, settings.popups, scheduleTick]);

    const closePopup = () => {
        if (!popup) return;
        if ((popup.frequency || 'once') === 'once') writeStorage(window.localStorage, `system-popup-once-${popup.id}`, 'shown');
        if ((popup.frequency || 'once') === 'always') dismissedAlwaysRef.current.add(`${popup.id}:${location.pathname}`);
        setPopup(null);
    };

    if (!popup) return null;
    return <div className="system-scheduled-popup-overlay" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) closePopup(); }}>
        <section className={`system-scheduled-popup${popup.imageUrl ? '' : ' no-image'}`} role="dialog" aria-modal="true" aria-labelledby="system-scheduled-popup-title">
            <button type="button" className="system-scheduled-popup-close" aria-label="Fechar aviso" onClick={closePopup}><LiaTimesSolid /></button>
            {popup.imageUrl && <img className="system-scheduled-popup-image" src={popup.imageUrl} alt={popup.imageAlt || ''} />}
            <div className="system-scheduled-popup-copy">
                {popup.eyebrow && <span>{popup.eyebrow}</span>}
                <h2 id="system-scheduled-popup-title">{popup.title || 'Aviso'}</h2>
                {popup.message && <p>{popup.message}</p>}
                <div className="system-scheduled-popup-actions">
                    {popup.buttonUrl && <a href={popup.buttonUrl} target={popup.buttonUrl.startsWith('/') ? undefined : '_blank'} rel={popup.buttonUrl.startsWith('/') ? undefined : 'noreferrer'} onClick={closePopup}>{popup.buttonLabel || 'Saiba mais'}</a>}
                    <button type="button" onClick={closePopup}>{popup.dismissLabel || 'Entendi'}</button>
                </div>
            </div>
        </section>
    </div>;
};

export default ScheduledPopupHost;
