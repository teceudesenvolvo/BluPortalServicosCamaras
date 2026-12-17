import React, { useContext, useState, useEffect, useMemo } from 'react';
import { onAuthStateChanged } from "../services/firebaseApi.js";
import { doc, onSnapshot } from "../services/firebaseApi.js";
import { auth, firestore } from "../services/firebaseApi.js"; // Importa a instância do auth
import PreLoader from '../components/PreLoader';

// 1. Cria o Contexto
const AuthContext = React.createContext();

// 2. Cria um Hook customizado para facilitar o uso do contexto
export function useAuth() {
    return useContext(AuthContext);
}

// 3. Cria o Componente Provedor
export function AuthProvider({ children }) {
    const [currentUser, setCurrentUser] = useState(null);
    const [role, setRole] = useState(null);
    const [roleLoading, setRoleLoading] = useState(true);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let unsubscribeProfile = null;
        const unsubscribeAuth = onAuthStateChanged(auth, user => {
            unsubscribeProfile?.();
            unsubscribeProfile = null;
            setRole(null);
            setRoleLoading(Boolean(user));
            setCurrentUser(user);
            setLoading(false);
            if (!user) {
                setRoleLoading(false);
                return;
            }
            unsubscribeProfile = onSnapshot(doc(firestore, 'users', user.uid), snapshot => {
                const profile = snapshot.data() || {};
                const profileRole = profile.tipo || profile.userType || profile.role;
                setRole(profileRole === 'root' ? 'Admin' : profileRole || 'Cidadão');
                setRoleLoading(false);
            }, () => {
                setRole('Cidadão');
                setRoleLoading(false);
            });
        });

        return () => {
            unsubscribeProfile?.();
            unsubscribeAuth();
        };
    }, []);

    const value = useMemo(() => ({
        currentUser, role, roleLoading,
        loading, // Exporta o estado de loading para os consumidores do contexto
        // Você pode adicionar funções como logout aqui
    }), [currentUser, loading, role, roleLoading]);

    if (loading) {
        return <PreLoader />;
    }

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}
