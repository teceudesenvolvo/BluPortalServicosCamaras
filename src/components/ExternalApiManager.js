import React, { useEffect, useState } from 'react';
import { LiaCheckCircleSolid, LiaCloudDownloadAltSolid, LiaCodeSolid, LiaExclamationTriangleSolid, LiaPlusSolid, LiaSaveSolid, LiaTimesSolid, LiaTrashAltSolid } from 'react-icons/lia';
import { fetchExternalIntegration } from '../utils/externalApiAdapter';

const TARGETS = ['noticias','vereadores','piel','tv-camara-playlist','balcao-cidadao','procon-fornecedores'];
const TARGET_FIELDS = {
    noticias: ['titulo', 'subtitulo', 'conteudo', 'capaUrl', 'status', 'autor', 'createdAt'],
    vereadores: ['id', 'name', 'cargo', 'partido', 'avatarUrl', 'email', 'userId'],
    piel: ['title', 'content', 'createdAt', 'publishedAt'],
    'tv-camara-playlist': ['videoId', 'title', 'description', 'thumbnailUrl', 'publishedAt', 'active'],
    'balcao-cidadao': ['id', 'titulo', 'descricao', 'status', 'createdAt'],
    'procon-fornecedores': ['id', 'razaoSocial', 'nomeFantasia', 'cnpj', 'ativo'],
};
const TYPES = ['string','number','boolean','date','array'];
const createIntegration = () => ({ id: crypto.randomUUID?.() || `api-${Date.now()}`, name: 'Notícias externas', target: 'noticias', url: '', responsePath: '', active: true, mappings: [{ targetField: 'titulo', sourceField: '', type: 'string' }, { targetField: 'subtitulo', sourceField: '', type: 'string' }, { targetField: 'conteudo', sourceField: '', type: 'string' }, { targetField: 'capaUrl', sourceField: '', type: 'string' }] });

export const JsonNode = ({ value, path = '', depth = 0, onSelect, selectedPath }) => {
    const isArray = Array.isArray(value);
    const isObject = value !== null && typeof value === 'object';
    if (isObject) {
        const entries = Object.entries(value);
        const limited = entries.slice(0, isArray ? 30 : 100);
        return <details className="external-json-node" open={depth < 2}>
            <summary>{isArray ? `Array · ${entries.length} itens` : `Objeto · ${entries.length} campos`}</summary>
            <div className="external-json-children">{limited.map(([key, child]) => {
                const childPath = path ? `${path}.${key}` : key;
                return <div className="external-json-entry" key={childPath}>
                    <span className="external-json-key">{isArray ? `[${key}]` : key}</span>
                    <JsonNode value={child} path={childPath} depth={depth + 1} onSelect={onSelect} selectedPath={selectedPath} />
                </div>;
            })}{entries.length > limited.length && <small className="external-json-truncated">Exibindo {limited.length} de {entries.length} itens.</small>}</div>
        </details>;
    }
    const display = value === null ? 'null' : typeof value === 'string' ? value : String(value);
    return <button type="button" className={`external-json-value ${selectedPath === path ? 'selected' : ''}`} onClick={() => onSelect(path)} title={`Usar o caminho ${path}`}>
        <code>{path || '(valor raiz)'}</code><span>{display.length > 100 ? `${display.slice(0, 100)}…` : display}</span>
    </button>;
};

const ExternalApiManager = ({ integrations = [], onChange }) => {
    const [selectedId, setSelectedId] = useState(integrations[0]?.id || '');
    const [selectedMappingIndex, setSelectedMappingIndex] = useState(0);
    const [testState, setTestState] = useState({ loading: false, error: '', raw: null, sample: null, data: null });
    const selected = integrations.find(item => item.id === selectedId);
    const selectedMappings = selected?.mappings || [];
    const rawJson = testState.raw === null ? '' : JSON.stringify(testState.raw, null, 2);
    useEffect(() => {
        if (!selectedId && integrations.length) setSelectedId(integrations[0].id || '');
    }, [integrations, selectedId]);
    const updateSelected = patch => onChange(integrations.map(item => item.id === selectedId ? { ...item, ...patch } : item));
    const addIntegration = () => { const item = createIntegration(); onChange([...integrations, item]); setSelectedId(item.id); setSelectedMappingIndex(0); setTestState({ loading: false, error: '', raw: null, sample: null, data: null }); };
    const removeIntegration = () => { onChange(integrations.filter(item => item.id !== selectedId)); setSelectedId(''); setTestState({ loading: false, error: '', raw: null, sample: null, data: null }); };
    const updateMapping = (index, patch) => updateSelected({ mappings: selectedMappings.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item) });
    const test = async () => { setTestState({ loading: true, error: '', raw: null, sample: null, data: null }); try { const result = await fetchExternalIntegration(selected, { preview: true }); if (!selected.responsePath && result.responsePath) updateSelected({ responsePath: result.responsePath }); setTestState({ loading: false, error: '', ...result }); } catch (error) { setTestState({ loading: false, error: error.message || 'Não foi possível consultar a API. Verifique a URL e o CORS.', raw: null, sample: null, data: null }); } };
    const selectJsonPath = path => {
        if (selectedMappingIndex < 0 || !selectedMappings[selectedMappingIndex]) return;
        updateMapping(selectedMappingIndex, { sourceField: path });
    };

    return <div className="external-api-manager">
        <header className="external-api-heading"><div><span><LiaCodeSolid /> Adaptador de APIs</span><h2>Integrações externas</h2><p>Leia a resposta JSON, associe campos externos ao modelo do portal e compartilhe a leitura com o aplicativo.</p></div><button onClick={addIntegration}><LiaPlusSolid /> Nova integração</button></header>
        <div className="system-readonly-note"><LiaExclamationTriangleSolid /><div><strong>Integração de leitura</strong><span>Os dados são consultados na API e transformados para exibição; esta configuração não grava dados na API externa. A origem precisa permitir acesso pelo navegador (CORS). Não inclua tokens na URL.</span></div></div>
        <div className="external-api-layout">
            <aside>{integrations.map(item => <button key={item.id} className={item.id === selectedId ? 'active' : ''} onClick={() => { setSelectedId(item.id); setSelectedMappingIndex(0); setTestState({ loading: false, error: '', raw: null, sample: null, data: null }); }}><span>{item.name || 'Integração sem nome'}</span><small>{item.target} · {item.active ? 'Ativa' : 'Pausada'}</small></button>)}{!integrations.length && <div><LiaCloudDownloadAltSolid /><strong>Nenhuma API cadastrada</strong><span>Crie uma integração para mapear os primeiros campos.</span></div>}</aside>
            <section>{selected ? <><div className="external-api-form-grid"><label><span>Nome da integração</span><input value={selected.name} onChange={event => updateSelected({ name: event.target.value })} /></label><label><span>Modelo de destino</span><select value={selected.target} onChange={event => { updateSelected({ target: event.target.value }); setTestState({ loading: false, error: '', raw: null, sample: null, data: null }); }} >{TARGETS.map(value => <option key={value}>{value}</option>)}</select></label><label className="wide"><span>URL da API externa</span><input type="url" value={selected.url} onChange={event => updateSelected({ url: event.target.value })} onBlur={() => { if (selected.url && !testState.raw && !testState.loading) test(); }} placeholder="https://api.exemplo.gov.br/noticias" /></label><label><span>Caminho da lista na resposta</span><input value={selected.responsePath} onChange={event => updateSelected({ responsePath: event.target.value })} placeholder="data.items (vazio usa a raiz)" /></label><label className="external-api-active"><input type="checkbox" checked={selected.active} onChange={event => updateSelected({ active: event.target.checked })} /><span>Integração ativa</span></label></div>
                <div className="external-mapping-heading"><div><h3>Mapeamento de campos</h3><p>Selecione uma linha e clique no valor correspondente do JSON para preencher o caminho.</p></div><button onClick={() => { updateSelected({ mappings: [...selectedMappings, { targetField: '', sourceField: '', type: 'string' }] }); setSelectedMappingIndex(selectedMappings.length); }}><LiaPlusSolid /> Campo</button></div>
                <div className="external-mapping-list">{selectedMappings.map((mapping,index) => <article key={index} className={selectedMappingIndex === index ? 'mapping-selected' : ''} onClick={() => setSelectedMappingIndex(index)}><input aria-label="Campo interno" list={`external-fields-${selected.id}`} value={mapping.targetField} onFocus={() => setSelectedMappingIndex(index)} onChange={event => updateMapping(index,{ targetField: event.target.value })} placeholder="titulo" /><datalist id={`external-fields-${selected.id}`}>{(TARGET_FIELDS[selected.target] || []).map(field => <option key={field} value={field} />)}</datalist><b>←</b><input aria-label="Campo da API" value={mapping.sourceField} onFocus={() => setSelectedMappingIndex(index)} onChange={event => updateMapping(index,{ sourceField: event.target.value })} placeholder="clique no JSON para escolher" /><select aria-label="Tipo" value={mapping.type} onChange={event => updateMapping(index,{ type: event.target.value })}>{TYPES.map(type => <option key={type}>{type}</option>)}</select><button aria-label="Remover campo" onClick={event => { event.stopPropagation(); updateSelected({ mappings: selectedMappings.filter((_,itemIndex) => itemIndex !== index) }); setSelectedMappingIndex(Math.max(0, selectedMappingIndex - (index < selectedMappingIndex ? 1 : 0))); }}><LiaTimesSolid /></button></article>)}</div>
                <footer className="external-api-actions"><button className="danger" onClick={removeIntegration}><LiaTrashAltSolid /> Excluir</button><button onClick={test} disabled={!selected.url || testState.loading}><LiaCloudDownloadAltSolid /> {testState.loading ? 'Lendo JSON...' : 'Ler / atualizar JSON'}</button><span><LiaSaveSolid /> Use “Salvar configurações” no topo para publicar.</span></footer>
                {testState.error && <div className="system-firebase-validation error"><LiaExclamationTriangleSolid /> {testState.error}</div>}
                {testState.raw !== null && <div className="external-api-preview"><span><LiaCheckCircleSolid /> JSON recebido · selecione um valor para endereçar o campo ativo</span><div className="external-json-viewer"><div className="external-json-sample"><h4>Amostra do primeiro registro</h4>{testState.sample && typeof testState.sample === 'object' ? <JsonNode value={testState.sample} onSelect={selectJsonPath} selectedPath={selectedMappings[selectedMappingIndex]?.sourceField || ''} /> : <p>A API não retornou uma lista nem um objeto de amostra. Ajuste o caminho da lista e leia novamente.</p>}</div><details className="external-json-raw"><summary>Ver resposta JSON completa</summary><pre>{rawJson.slice(0, 200000)}{rawJson.length > 200000 ? '\n… resposta truncada na visualização …' : ''}</pre></details></div><div className="external-api-mapped-preview"><strong>Prévia transformada · não grava dados</strong><pre>{JSON.stringify(testState.data, null, 2)}</pre></div></div>}
            </> : <div className="system-collection-placeholder"><LiaCodeSolid /><strong>Selecione ou crie uma integração</strong><span>Defina a URL e relacione as propriedades externas aos campos usados nos módulos.</span></div>}</section>
        </div>
    </div>;
};
export default ExternalApiManager;
