import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { addDoc, collection, deleteDoc, doc, onSnapshot, query, serverTimestamp, updateDoc, where } from '../../services/firebaseApi.js';
import { firestore } from '../../services/firebaseApi.js';
import { useAuth } from '../../contexts/FirebaseAuthContext';
import Sidebar from '../../components/Sidebar';
import config from '../../config';

const blank = { titulo: '', subtitulo: '', conteudo: '', capaUrl: '', status: 'Rascunho' };
const plain = value => String(value || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

export default function VereadorComunica() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [news, setNews] = useState([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const vereadorId = profile?.vereadorPublicoId || '';
  useEffect(() => {
    if (!currentUser?.uid) return undefined;
    return onSnapshot(doc(firestore, 'users', currentUser.uid), snapshot => setProfile(snapshot.exists() ? snapshot.data() : null));
  }, [currentUser?.uid]);
  useEffect(() => {
    if (!vereadorId) return undefined;
    return onSnapshot(query(collection(firestore, 'noticias'), where('vereadorId', '==', vereadorId)), snapshot => setNews(snapshot.docs.map(item => ({ id: item.id, ...item.data() }))));
  }, [vereadorId]);
  const sorted = useMemo(() => news.filter(item => item.authorUserId === currentUser?.uid).sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0)), [currentUser?.uid, news]);
  const startEdit = item => { setEditing(item || null); setForm(item ? { ...blank, ...item } : blank); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const save = async status => {
    if (!form.titulo.trim() || !form.conteudo.trim()) return window.alert('Informe o título e o conteúdo da notícia.');
    setSaving(true);
    try {
      const vereadorNome = profile.vereadorNome || profile.name || profile.nome || currentUser.displayName || 'Vereador';
      const values = { titulo: form.titulo.trim(), subtitulo: form.subtitulo.trim(), conteudo: form.conteudo.trim(), capaUrl: form.capaUrl.trim(), status, autor: `Vereador ${vereadorNome} Comunica`, authorType: 'Vereador', authorUserId: currentUser.uid, vereadorId, vereadorNome, flavorId: profile.flavorId || config.cityCollection, ...(status !== 'Publicado' ? { notificationSentAt: null } : {}), updatedAt: serverTimestamp() };
      if (editing) {
        if (editing.authorUserId !== currentUser.uid) throw new Error('Você só pode editar suas próprias notícias.');
        await updateDoc(doc(firestore, 'noticias', editing.id), values);
      } else await addDoc(collection(firestore, 'noticias'), { ...values, createdBy: currentUser.uid, createdAt: serverTimestamp() });
      startEdit(null);
    } catch (error) { window.alert(error.message || 'Não foi possível salvar a notícia.'); }
    finally { setSaving(false); }
  };
  const remove = async item => {
    if (item.authorUserId !== currentUser.uid) return window.alert('Você só pode excluir suas próprias notícias.');
    if (!window.confirm('Excluir esta notícia?')) return;
    await deleteDoc(doc(firestore, 'noticias', item.id));
    if (editing?.id === item.id) startEdit(null);
  };
  if (!currentUser) return null;
  if (!profile || profile.tipo !== 'Vereador' || !vereadorId) return <div className="dashboard-layout"><Sidebar onItemClick={path => window.location.assign(path)} /><main className="dashboard-content"><h1>Vínculo de vereador pendente</h1><p>Peça à administração para vincular sua conta a um vereador cadastrado.</p></main></div>;
  return <div className="dashboard-layout"><Sidebar onItemClick={path => window.location.assign(path)} /><main className="dashboard-content"><header className="page-header-container"><div className="header-title-section"><span className="escola-kicker">Página do vereador</span><h1>Vereador {profile.vereadorNome || profile.name || profile.nome || 'Comunica'}</h1><p>Publique comunicados para os cidadãos.</p></div></header>
    <section className="admin-card" style={{ maxWidth: 900, padding: 24, marginBottom: 28 }}><h2>{editing ? 'Editar notícia' : 'Nova notícia'}</h2>
      <label>Título<input value={form.titulo} onChange={e => setForm({ ...form, titulo: e.target.value })} /></label>
      <label>Resumo<input value={form.subtitulo} onChange={e => setForm({ ...form, subtitulo: e.target.value })} /></label>
      <label>Imagem de capa (URL)<input value={form.capaUrl} onChange={e => setForm({ ...form, capaUrl: e.target.value })} /></label>
      <label>Conteúdo<textarea rows="10" value={form.conteudo} onChange={e => setForm({ ...form, conteudo: e.target.value })} /></label>
      <button className="btn-primary" disabled={saving} onClick={() => save('Publicado')}>{saving ? 'Salvando...' : 'Publicar notícia'}</button> <button className="btn-secondary" disabled={saving} onClick={() => save('Rascunho')}>Salvar rascunho</button>{editing && <button className="btn-danger" onClick={() => remove(editing)}>Excluir</button>}
    </section><section><h2>Minhas publicações</h2>{sorted.length ? sorted.map(item => <article className="admin-card" key={item.id} style={{ padding: 18, marginBottom: 12 }}><h3>{item.titulo}</h3><p>{plain(item.subtitulo || item.conteudo).slice(0, 220)}</p><small>{item.status} · {item.autor}</small><div><button className="btn-secondary" onClick={() => startEdit(item)}>Editar</button> <button className="btn-danger" onClick={() => remove(item)}>Excluir</button></div></article>) : <p>Nenhuma publicação ainda.</p>}</section><button className="btn-secondary" onClick={() => navigate('/noticias')}>Ver notícias públicas</button></main></div>;
}

