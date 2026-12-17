import { fetchExternalIntegration } from './externalApiAdapter';

const readPath = (source, path = '') => String(path || '').split('.').filter(Boolean).reduce((value, key) => value?.[key], source);

const normalizeCouncilor = (record, fields = {}) => ({
  id: String(readPath(record, fields.id || 'id') || ''),
  userId: String(readPath(record, fields.userId || 'userId') || ''),
  name: String(readPath(record, fields.name || 'nome') || ''),
  cargo: String(readPath(record, fields.cargo || 'nome_parlamentar') || 'Vereador(a)'),
  partido: String(readPath(record, fields.party || 'partido.sigla') || ''),
  avatarUrl: String(readPath(record, fields.photo || 'foto') || ''),
  email: String(readPath(record, fields.email || 'email') || ''),
  external: true,
});

export const fetchLegislativeCouncilors = async settings => {
  const config = settings?.integrations?.legislativeApi;
  if (!config?.enabled || !config.url) return null;
  const fieldNames = ['id', 'userId', 'name', 'cargo', 'party', 'photo', 'email'];
  const mappings = fieldNames.map(targetField => ({
    targetField,
    sourceField: config.fields?.[targetField] || '',
    type: 'string',
  }));
  const result = await fetchExternalIntegration({
    target: 'legislativeApi',
    url: config.url,
    responsePath: config.responsePath,
    mappings,
  }, { limit: 1000 });
  return result.data.map(record => normalizeCouncilor(record, {
    id: 'id', userId: 'userId', name: 'name', cargo: 'cargo',
    party: 'party', photo: 'photo', email: 'email',
  })).filter(item => item.name);
};
