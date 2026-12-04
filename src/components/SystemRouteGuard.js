import React from 'react';
import { canAccessModule } from '../config/rolePermissions';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/FirebaseAuthContext';
import { useSystemControl } from '../contexts/SystemControlContext';
import { findModuleByPath, isSystemRootEmail } from '../config/systemModules';
import './SystemPageCustomization.css';

export const OwnerRoute = ({ children }) => {
    const { currentUser, loading: authLoading } = useAuth();
    const { settings, loading: settingsLoading } = useSystemControl();
    if (authLoading || settingsLoading) return null;
    return isSystemRootEmail(settings, currentUser?.email) ? children : <Navigate to="/dashboard" replace />;
};

export const ModuleRoute = ({ children, surface, enabledBy, moduleId }) => {
    const location = useLocation();
    const { currentUser, role, roleLoading } = useAuth();
    const { settings, loading } = useSystemControl();
    const module = moduleId ? { id: moduleId } : findModuleByPath(location.pathname);
    if (loading || roleLoading) return null;
    if (enabledBy && settings.modules?.[enabledBy]?.admin !== true) {
        return <main className="dashboard-content"><h1>Cadastro indisponível</h1><p>O cadastro de empresas fica disponível quando o módulo Gestão de Contratos estiver ativo.</p><a href="/dashboard">Voltar ao início</a></main>;
    }
    if (!module || canAccessModule(settings, role, currentUser?.email, module.id, surface)) {
        return module ? <ModulePageCustomization module={module} settings={settings}>{children}</ModulePageCustomization> : children;
    }
    return <main className="dashboard-content"><h1>Acesso indisponível</h1><p>Seu perfil não tem acesso a este módulo ou ele foi desativado.</p><a href="/dashboard">Voltar ao início</a></main>;
};

const ModulePageCustomization = ({ module, settings, children }) => {
    const page = settings.modules?.[module.id]?.pageCustomization || {};
    const customColors = Boolean(page.primaryColor || page.accentColor || page.backgroundColor || page.textColor);
    const showHeader = Boolean(page.showHeader && (page.title || page.description || page.imageUrl));
    const style = {
        ...(page.primaryColor ? { '--module-custom-primary': page.primaryColor } : {}),
        ...(page.accentColor ? { '--module-custom-accent': page.accentColor } : {}),
        ...(page.backgroundColor ? { '--module-custom-background': page.backgroundColor } : {}),
        ...(page.textColor ? { '--module-custom-text': page.textColor } : {}),
    };
    if (!customColors && !showHeader) return children;
    return <div className={`system-module-customized ${customColors ? 'has-custom-colors' : ''}`} style={style}>
        {showHeader && <header className="system-module-custom-header" style={page.imageUrl ? { backgroundImage: `linear-gradient(110deg, color-mix(in srgb, ${page.primaryColor || '#0b4f8a'} 88%, transparent), rgba(9, 28, 50, .58)), url("${page.imageUrl}")` } : undefined}>
            <span>{module.name}</span>
            <h1>{page.title || module.name}</h1>
            {page.description && <p>{page.description}</p>}
        </header>}
        <div className={showHeader ? 'system-module-custom-content has-custom-header' : 'system-module-custom-content'}>{children}</div>
    </div>;
};
