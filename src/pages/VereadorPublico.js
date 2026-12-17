import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { collection, doc, getDoc, onSnapshot, query, where } from '../services/firebaseApi.js';
import { firestore } from '../services/firebaseApi.js';
import Sidebar from '../components/Sidebar';

export default function VereadorPublico() {
  const { vereadorId } = useParams();
  const [vereador, setVereador] = useState(null);
  const [news, setNews] = useState([]);
  useEffect(() => {
    let active = true;
    getDoc(doc(firestore, 'vereadores', vereadorId)).then(snapshot => {
      if (active) setVereador(snapshot.exists() ? snapshot.data() : null);
    }).catch(() => { if (active) setVereador(null); });
    return () => { active = false; };
  }, [vereadorId]);
  useEffect(() => onSnapshot(query(collection(firestore, 'noticias'), where('vereadorId', '==', vereadorId)), snapshot => {
    setNews(snapshot.docs.map(item => ({ id: item.id, ...item.data() })).filter(item => ['Publicado', 'publicado', 'published'].includes(item.status)).sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0)));
  }, () => setNews([])), [vereadorId]);
  return <div className="dashboard-layout"><Sidebar onItemClick={path => window.location.assign(path)} /><main className="dashboard-content">
    <header className="page-header-container"><div className="header-title-section"><span className="escola-kicker">Legislativo municipal</span><h1>{vereador?.name || vereador?.nome || 'Vereador'}</h1><p>{vereador?.cargo || 'Vereador(a)'}{vereador?.partido ? ` · ${vereador.partido}` : ''}</p></div></header>
    <section>{vereador?.biografia && <article className="admin-card" style={{ padding: 22, marginBottom: 24 }}><h2>Sobre</h2><div dangerouslySetInnerHTML={{ __html: String(vereador.biografia).replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '') }} /></article>}
      <h2>Vereador {vereador?.name || vereador?.nome || ''} Comunica</h2>{news.length ? news.map(item => <article className="admin-card" key={item.id} style={{ padding: 20, margin: '14px 0' }}>{item.capaUrl && <img src={item.capaUrl} alt="" style={{ width: '100%', maxHeight: 360, objectFit: 'cover', borderRadius: 12 }} />}<p><small>{item.autor || 'Vereador Comunica'}</small></p><h3>{item.titulo}</h3>{item.subtitulo && <p>{item.subtitulo}</p>}<div className="ql-editor" dangerouslySetInnerHTML={{ __html: String(item.conteudo || '').replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '').replace(/\son\w+\s*=\s*(['"]).*?\1/gi, '') }} /></article>) : <p>Nenhuma notícia publicada por este vereador.</p>}
    </section></main></div>;
}

