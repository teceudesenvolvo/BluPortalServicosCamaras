import { auth, getFirebaseFunctionUrl } from '../services/firebaseApi';

const readPath = (source, path = '') => String(path || '')
    .replace(/^\$\.?/, '')
    .replace(/\[(\d+)\]/g, '.$1')
    .split('.').filter(Boolean)
    .reduce((value, key) => value?.[key], source);

const isRecordArray = value => Array.isArray(value)
    && value.some(item => item && typeof item === 'object' && !Array.isArray(item));

const findRecordArrayPath = (value, path = '') => {
    if (!value || typeof value !== 'object') return '';
    const preferredKeys = ['data', 'results', 'items', 'records', 'list', 'content'];
    for (const key of preferredKeys) {
        if (isRecordArray(value[key])) return path ? `${path}.${key}` : key;
    }
    for (const [key, child] of Object.entries(value)) {
        if (isRecordArray(child)) return path ? `${path}.${key}` : key;
    }
    for (const [key, child] of Object.entries(value)) {
        if (!child || typeof child !== 'object' || Array.isArray(child)) continue;
        const nestedPath = findRecordArrayPath(child, path ? `${path}.${key}` : key);
        if (nestedPath) return nestedPath;
    }
    return '';
};

const castValue = (value, type) => {
    if (type === 'number') return value === '' || value == null ? null : Number(value);
    if (type === 'boolean') return value === true || value === 'true' || value === 1 || value === '1';
    if (type === 'date') {
        if (!value) return null;
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? null : date.toISOString();
    }
    if (type === 'array') return Array.isArray(value) ? value : value == null ? [] : [value];
    return value == null ? '' : String(value);
};

export const mapExternalRecord = (record, mappings = []) => Object.fromEntries(
    mappings.filter(item => item.targetField && item.sourceField).map(item => [
        item.targetField.trim(),
        castValue(readPath(record, item.sourceField.trim()), item.type || 'string'),
    ]),
);

const fetchExternalPayload = async (integration, { preview = false } = {}) => {
    let proxyError = null;
    if (integration.target) {
        try {
            const proxyUrl = new URL(getFirebaseFunctionUrl('externalApiProxy'));
            proxyUrl.searchParams.set('target', integration.target);
            const headers = { Accept: 'application/json' };
            if (preview) {
                const token = await auth.currentUser?.getIdToken();
                if (token) headers.Authorization = `Bearer ${token}`;
                proxyUrl.searchParams.set('preview', '1');
                proxyUrl.searchParams.set('url', integration.url);
            }
            const proxyResponse = await fetch(proxyUrl.toString(), {
                headers,
                signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout
                    ? AbortSignal.timeout(15000)
                    : undefined,
            });
            const configuredUrl = proxyResponse.headers.get('X-External-API-URL');
            const expectedUrl = new URL(integration.url).toString();
            if (proxyResponse.ok && configuredUrl && configuredUrl === expectedUrl) {
                return proxyResponse.json();
            }
            proxyError = new Error((await proxyResponse.json().catch(() => ({}))).error
                || 'A leitura intermediada não está disponível para esta URL.');
        } catch (error) {
            proxyError = error;
        }
    }

    try {
        const response = await fetch(integration.url, {
            method: 'GET',
            headers: { Accept: 'application/json' },
            signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout
                ? AbortSignal.timeout(15000)
                : undefined,
        });
        if (!response.ok) throw new Error(`A API respondeu HTTP ${response.status}.`);
        return await response.json();
    } catch (error) {
        if (proxyError) {
            throw new Error(`A API bloqueia a leitura pelo navegador. Salve a integração no Controle do Sistema e tente novamente. ${proxyError.message}`);
        }
        throw error;
    }
};

export const fetchExternalIntegration = async (integration, options = {}) => {
    const { limit = 5 } = options;
    const payload = await fetchExternalPayload(integration, options);
    const responsePath = integration.responsePath || findRecordArrayPath(payload);
    const source = responsePath ? readPath(payload, responsePath) : payload;
    const records = Array.isArray(source) ? source : source ? [source] : [];
    return {
        raw: payload,
        responsePath,
        sample: records[0] || null,
        data: records.slice(0, limit).map(record => mapExternalRecord(record, integration.mappings)),
    };
};

export const getExternalIntegration = (integrations = [], target) => integrations.find(item => (
    item?.active !== false && item.target === target && item.url
));

export const fetchExternalTargetRecords = async (integrations = [], target) => {
    const integration = getExternalIntegration(integrations, target);
    if (!integration) return null;
    const result = await fetchExternalIntegration(integration);
    return result.data;
};
