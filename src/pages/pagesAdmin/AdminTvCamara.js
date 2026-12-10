import React, { useEffect, useMemo, useState } from 'react';
import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    getDoc,
    getDocs,
    limit,
    onSnapshot,
    orderBy,
    query,
    serverTimestamp,
    updateDoc,
} from "../../services/firebaseApi.js";
import {
    LiaExternalLinkAltSolid,
    LiaKeySolid,
    LiaLinkSolid,
    LiaMicrophoneSolid,
    LiaCopySolid,
    LiaPlayCircleSolid,
    LiaPlusSolid,
    LiaSyncSolid,
    LiaTrashAltSolid,
    LiaTvSolid,
} from 'react-icons/lia';
import AdminSidebar from '../../components/AdminSidebar';
import { auth, firestore } from "../../services/firebaseApi.js";
import { callFirebaseFunction, requestFirebaseFunction } from '../../services/firebaseApi';
import { useSystemControl } from '../../contexts/SystemControlContext';
import {
    buildPlayerUrl,
    extractYoutubeVideoId,
    fetchEndpointVideos,
    fetchManualPlaylistVideos,
    fetchPublicChannelVideos,
    formatVideoDate,
    getYoutubeThumbnail,
    mergeTvCamaraVideos,
    normalizeVideo,
    tvCamaraLogsCollection,
    tvCamaraPlaylistCollection,
    videosEndpoint,
    youtubeFunctionInvokerEndpoint,
    youtubeFunctions,
} from '../../utils/tvCamara';

const formatLogDate = (value) => {
    const date = value?.toDate ? value.toDate() : new Date(value || '');
    if (Number.isNaN(date.getTime())) return 'Sem data';
    return date.toLocaleString('pt-BR');
};

const plainTextFromTranscript = value => {
    const raw = typeof value === 'string' ? value : value?.html || value?.transcript || '';
    if (!raw) return '';
    const parsed = new DOMParser().parseFromString(raw, 'text/html');
    return (parsed.body.textContent || raw.replace(/<[^>]*>/g, ''))
        .replace(/[ \t]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
};

const AdminTvCamara = () => {
    const { settings: systemSettings } = useSystemControl();
    const youtubeApiEndpoint = String(systemSettings.integrations?.youtubeApiUrl || videosEndpoint).trim();
    const [manualVideos, setManualVideos] = useState([]);
    const [endpointVideos, setEndpointVideos] = useState([]);
    const [publicChannelVideos, setPublicChannelVideos] = useState([]);
    const [logs, setLogs] = useState([]);
    const [selectedVideo, setSelectedVideo] = useState(null);
    const [loading, setLoading] = useState(true);
    const [monitoring, setMonitoring] = useState(false);
    const [runningFunctions, setRunningFunctions] = useState({});
    const [oauthLoading, setOauthLoading] = useState(false);
    const [oauthCallbackUrl, setOauthCallbackUrl] = useState('');
    const [oauthAuthUrl, setOauthAuthUrl] = useState('');
    const [oauthResult, setOauthResult] = useState('');
    const [activeLogFunction, setActiveLogFunction] = useState('all');
    const [activeTab, setActiveTab] = useState('transcription');
    const [error, setError] = useState('');
    const [transcriptionVideoId, setTranscriptionVideoId] = useState('');
    const [transcriptionRunning, setTranscriptionRunning] = useState(false);
    const [transcriptionStatus, setTranscriptionStatus] = useState('');
    const [transcriptionResult, setTranscriptionResult] = useState(null);
    const [transcriptionError, setTranscriptionError] = useState('');
    const [transcriptionJobId, setTranscriptionJobId] = useState('');
    const [syncingPlaylist, setSyncingPlaylist] = useState(false);
    const [playlistSyncFeedback, setPlaylistSyncFeedback] = useState('');
    const [publicChannelUrl, setPublicChannelUrl] = useState('');
    const [publicChannelState, setPublicChannelState] = useState(null);
    const [savingPublicChannel, setSavingPublicChannel] = useState(false);
    const [publicChannelFeedback, setPublicChannelFeedback] = useState('');
    const [formData, setFormData] = useState({
        url: '',
        title: '',
        description: '',
    });

    const mergedVideos = useMemo(() => mergeTvCamaraVideos(manualVideos, endpointVideos, publicChannelVideos), [manualVideos, endpointVideos, publicChannelVideos]);
    const playerUrl = buildPlayerUrl(selectedVideo?.videoId);
    const filteredLogs = useMemo(() => (
        activeLogFunction === 'all'
            ? logs
            : logs.filter(log => (log.functionName || log.functionId) === activeLogFunction)
    ), [activeLogFunction, logs]);
    const logsByFunction = useMemo(() => youtubeFunctions.map((youtubeFunction) => ({
        ...youtubeFunction,
        lastLog: logs.find(log => (log.functionName || log.functionId) === youtubeFunction.id || (log.functionName || log.functionId) === youtubeFunction.name),
        totalLogs: logs.filter(log => (log.functionName || log.functionId) === youtubeFunction.id || (log.functionName || log.functionId) === youtubeFunction.name).length,
    })), [logs]);
    const youtubeFunctionCards = useMemo(() => youtubeFunctions.filter(item => item.type !== 'firestore-action'), []);

    useEffect(() => {
        if (!transcriptionJobId) return undefined;
        return onSnapshot(doc(firestore, 'tv-camara-transcriptions', transcriptionJobId), snapshot => {
            if (!snapshot.exists()) {
                setTranscriptionRunning(false);
                setTranscriptionError('O processamento não foi encontrado.');
                return;
            }
            const job = snapshot.data();
            const statusMessages = {
                queued: 'Aguardando início do processamento...',
                processing: 'Extraindo a transcrição do vídeo...',
                completed: 'Transcrição concluída.',
            };
            if (job.status === 'completed') {
                setTranscriptionResult({ transcript: job.transcription, language: job.language });
                setTranscriptionStatus(statusMessages.completed);
                setTranscriptionRunning(false);
            } else if (job.status === 'error') {
                setTranscriptionError(job.error || 'Não foi possível transcrever este vídeo.');
                setTranscriptionStatus('');
                setTranscriptionRunning(false);
            } else {
                setTranscriptionStatus(statusMessages[job.status] || 'Processando transcrição...');
            }
        }, subscriptionError => {
            setTranscriptionError(subscriptionError.message || 'Não foi possível acompanhar a transcrição.');
            setTranscriptionRunning(false);
        });
    }, [transcriptionJobId]);

    const handleTranscribeYoutube = async event => {
        event.preventDefault();
        const video = endpointVideos.find(item => item.videoId === transcriptionVideoId);
        if (!video) {
            setTranscriptionError('Selecione um vídeo disponível na playlist da TV Câmara.');
            return;
        }
        if (!auth.currentUser) {
            setTranscriptionError('Sua sessão expirou. Entre novamente para transcrever.');
            return;
        }
        setTranscriptionRunning(true);
        setTranscriptionError('');
        setTranscriptionResult(null);
        setTranscriptionStatus('Enviando solicitação ao portal...');

        try {
            const response = await callFirebaseFunction('startTvCamaraTranscription', {
                videoId: video.videoId,
                videoTitle: video.title || 'Sessão da TV Câmara',
                videoSource: video.source || 'playlist',
            });
            setTranscriptionJobId(response.data.jobId);
            setTranscriptionStatus('Transcrição enviada para processamento.');
        } catch (transcriptionFailure) {
            setTranscriptionError(transcriptionFailure.message || 'Não foi possível iniciar a transcrição.');
            setTranscriptionStatus('');
            setTranscriptionRunning(false);
        }
    };

    const handleCopyTranscription = async () => {
        const text = plainTextFromTranscript(transcriptionResult);
        if (!text) return;
        try {
            await navigator.clipboard.writeText(text);
            setTranscriptionStatus('Transcrição copiada para a área de transferência.');
        } catch (copyError) {
            setTranscriptionError(copyError.message || 'Não foi possível copiar o texto.');
        }
    };

    const getAuthHeaders = async () => {
        const token = await auth.currentUser?.getIdToken();
        if (!token) {
            throw new Error('Sessão expirada. Faça login novamente para renovar o token do YouTube.');
        }

        return {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
        };
    };

    const registerYoutubeLog = async ({
        functionId = 'playlistManualTvCamara',
        status = 'success',
        message,
        durationMs = 0,
        details = {},
        endpoint = null,
        httpStatus = null,
        videosCount = null,
    }) => {
        const youtubeFunction = youtubeFunctions.find(item => item.id === functionId) || youtubeFunctions[0];
        await addDoc(collection(firestore, tvCamaraLogsCollection), {
            status,
            category: 'youtube',
            functionId: youtubeFunction.id,
            functionName: youtubeFunction.name,
            functionLabel: youtubeFunction.label,
            endpoint: endpoint || youtubeFunction.endpoint || null,
            httpStatus,
            durationMs,
            videosCount,
            message,
            details,
            createdAt: serverTimestamp(),
            createdBy: auth.currentUser?.email || 'admin',
        });
    };

    const fetchLogs = async () => {
        const snapshot = await getDocs(query(
            collection(firestore, tvCamaraLogsCollection),
            orderBy('createdAt', 'desc'),
            limit(25),
        ));

        setLogs(snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() })));
    };

    const syncYoutubeLogs = async (functionId = 'all') => {
        try {
            const response = await requestFirebaseFunction('syncYoutubeFunctionLogs', {
                method: 'POST',
                headers: await getAuthHeaders(),
                body: JSON.stringify({ functionId }),
            });
            const payload = await response.json().catch(() => ({}));

            if (!response.ok || payload?.ok === false) {
                throw new Error(payload?.error || `Falha HTTP ${response.status}`);
            }

            return payload;
        } catch (syncError) {
            console.error('Erro ao sincronizar logs do YouTube:', syncError);
            return null;
        }
    };

    const refreshYoutubeLogs = async (functionId = 'all') => {
        const syncTarget = functionId === 'playlistManualTvCamara' ? 'all' : functionId;
        await syncYoutubeLogs(syncTarget);
        await fetchLogs();
    };

    const fetchManualVideos = async () => {
        const videos = await fetchManualPlaylistVideos();
        setManualVideos(videos);
    };

    const fetchPublicChannelData = async () => {
        const [settingsSnapshot, videos] = await Promise.all([
            getDoc(doc(firestore, 'tv-camara-settings', 'public-channel')),
            fetchPublicChannelVideos(),
        ]);
        const config = settingsSnapshot.exists() ? settingsSnapshot.data() : {};
        setPublicChannelUrl(config.channelUrl || config.channelId || '');
        setPublicChannelState(config);
        setPublicChannelVideos(videos);
    };

    const callYoutubeFunction = async (youtubeFunction, { silent = false } = {}) => {
        if (!youtubeFunction?.endpoint) return null;
        if (youtubeFunction.callable === false) {
            const message = `${youtubeFunction.label} é gerenciada automaticamente nesta instalação e não deve ser chamada manualmente pelo portal.`;
            if (!silent) alert(message);
            throw new Error(message);
        }

        setRunningFunctions(prev => ({ ...prev, [youtubeFunction.id]: true }));
        const startedAt = Date.now();

        try {
            const response = await requestFirebaseFunction('invokeYoutubeFunction', {
                method: 'POST',
                headers: {
                    Accept: 'application/json, text/plain, */*',
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    functionName: youtubeFunction.name,
                    source: 'admin-tv-camara',
                    calledAt: new Date().toISOString(),
                }),
            });
            const durationMs = Date.now() - startedAt;
            const contentType = response.headers.get('content-type') || '';
            const responseText = await response.text();
            let payload = responseText;
            if (contentType.includes('application/json') && responseText) {
                payload = JSON.parse(responseText);
            }

            if (!response.ok || payload?.success === false) {
                throw new Error(payload?.error || payload?.payload?.error || `Falha HTTP ${payload?.httpStatus || response.status}`);
            }

            const targetPayload = payload?.payload || payload;
            const videos = Array.isArray(targetPayload?.videos) ? targetPayload.videos : [];
            await registerYoutubeLog({
                functionId: youtubeFunction.id,
                status: 'success',
                httpStatus: payload?.httpStatus || response.status,
                durationMs: payload?.durationMs || durationMs,
                videosCount: videos.length || null,
                endpoint: youtubeFunction.endpoint,
                message: `${youtubeFunction.name} executada com sucesso${videos.length ? ` com ${videos.length} vídeo(s)` : ''}.`,
                details: {
                    method: youtubeFunction.method || 'GET',
                    responseType: contentType || 'text/plain',
                    proxyEndpoint: youtubeFunctionInvokerEndpoint,
                    payloadPreview: typeof targetPayload === 'string' ? targetPayload.slice(0, 500) : Object.keys(targetPayload || {}),
                },
            });

            if (youtubeFunction.id === 'listarVideosTvCamara') {
                const normalizedVideos = Array.isArray(targetPayload?.videos)
                    ? targetPayload.videos.map(video => normalizeVideo(video, 'endpoint'))
                    : [];
                setEndpointVideos(normalizedVideos);
                setSelectedVideo(current => normalizedVideos.find(video => video.videoId === current?.videoId) || normalizedVideos[0] || null);
            }

            if (!silent) alert(`${youtubeFunction.name} executada com sucesso.`);
            return targetPayload;
        } catch (functionError) {
            const durationMs = Date.now() - startedAt;
            await registerYoutubeLog({
                functionId: youtubeFunction.id,
                status: 'error',
                durationMs,
                endpoint: youtubeFunction.endpoint,
                message: functionError.message || `Erro ao executar ${youtubeFunction.name}.`,
                details: {
                    method: youtubeFunction.method || 'GET',
                    errorName: functionError.name || 'Error',
                },
            });
            if (!silent) alert(`Erro ao executar ${youtubeFunction.name}: ${functionError.message}`);
            throw functionError;
        } finally {
            setRunningFunctions(prev => ({ ...prev, [youtubeFunction.id]: false }));
            refreshYoutubeLogs(youtubeFunction.id);
        }
    };

    const monitorEndpoint = async ({ silent = false, fresh = false } = {}) => {
        setMonitoring(true);
        setError('');
        const startedAt = Date.now();

        try {
            const result = await fetchEndpointVideos({ fresh, endpoint: youtubeApiEndpoint });
            setEndpointVideos(result.videos);
            setSelectedVideo(current => result.videos.find(video => video.videoId === current?.videoId) || result.videos[0] || null);

            await registerYoutubeLog({
                functionId: 'listarVideosTvCamara',
                status: 'success',
                httpStatus: result.status,
                durationMs: result.durationMs,
                videosCount: result.videos.length,
                endpoint: youtubeApiEndpoint,
                message: `Listagem concluída com ${result.videos.length} vídeo(s)` +
                    `${result.payload?.playlistId ? ` da playlist ${result.payload.playlistId}` : ''}` +
                    `${Number.isFinite(result.payload?.apiReportedTotal) ? ` · YouTube informa ${result.payload.apiReportedTotal} item(ns)` : ''}` +
                    `${Number.isFinite(result.payload?.pageCount) ? ` · ${result.payload.pageCount} página(s)` : ''}` +
                    `${result.payload?.source ? ` · fonte ${result.payload.source}` : ''}` +
                    `${result.fallback ? ` · contingência após erro: ${result.primaryError}` : ''}.`,
                details: {
                    payloadKeys: Object.keys(result.payload || {}),
                    playlistId: result.payload?.playlistId || null,
                    reportedTotal: result.payload?.total ?? null,
                    apiReportedTotal: result.payload?.apiReportedTotal ?? null,
                    pageCount: result.payload?.pageCount ?? null,
                    source: result.payload?.source || null,
                    fallback: Boolean(result.fallback),
                    primaryError: result.primaryError || null,
                },
            });

            if (!silent) alert('Monitoramento concluído com sucesso.');
            return result;
        } catch (monitorError) {
            const durationMs = Date.now() - startedAt;
            setError(monitorError.message || 'Erro ao consultar a função.');

            await registerYoutubeLog({
                functionId: 'listarVideosTvCamara',
                status: 'error',
                durationMs,
                endpoint: youtubeApiEndpoint,
                message: monitorError.message || 'Erro ao consultar a função listarVideosTvCamara.',
                details: {
                    errorName: monitorError.name || 'Error',
                },
            });
            return null;
        } finally {
            setMonitoring(false);
            refreshYoutubeLogs('listarVideosTvCamara');
        }
    };

    const handleRunYoutubeFunction = async (youtubeFunction) => {
        setError('');
        try {
            if (youtubeFunction.callable === false) {
                const message = `${youtubeFunction.label} é ${youtubeFunction.statusLabel?.toLowerCase() || 'automática'} e permanece ativa nesta instalação.`;
                setError(message);
                await registerYoutubeLog({
                    functionId: youtubeFunction.id,
                    status: 'success',
                    endpoint: youtubeFunction.endpoint,
                    message,
                    details: {
                        action: 'manual-call-blocked',
                        reason: 'scheduled-or-webhook-function',
                    },
                });
                await refreshYoutubeLogs(youtubeFunction.id);
                return;
            }

            if (youtubeFunction.id === 'listarVideosTvCamara') {
                await monitorEndpoint();
                return;
            }

            await callYoutubeFunction(youtubeFunction);
        } catch (runError) {
            console.error(`Erro ao executar ${youtubeFunction.name}:`, runError);
            setError(runError.message || `Erro ao executar ${youtubeFunction.name}.`);
        }
    };

    const fetchData = async ({ freshPlaylist = false } = {}) => {
        setLoading(true);
        setError('');
        try {
            const results = await Promise.allSettled([
                fetchManualVideos(),
                fetchPublicChannelData(),
                monitorEndpoint({ silent: true, fresh: freshPlaylist }),
                refreshYoutubeLogs(),
            ]);
            const failed = results.find(result => result.status === 'rejected');
            if (failed) console.warn('Parte dos dados da TV Câmara não pôde ser carregada:', failed.reason);
            return results[1].status === 'fulfilled' ? results[1].value : null;
        } catch (loadError) {
            console.error('Erro ao carregar admin TV Câmara:', loadError);
            setError('Não foi possível carregar a administração da TV Câmara.');
        } finally {
            setLoading(false);
        }
    };

    const handleSavePublicChannel = async (event) => {
        event.preventDefault();
        if (!publicChannelUrl.trim()) {
            setError('Informe o link público ou o ID do canal do YouTube.');
            return;
        }
        setSavingPublicChannel(true);
        setError('');
        setPublicChannelFeedback('Validando o canal público e buscando os vídeos recentes...');
        try {
            const response = await callFirebaseFunction('saveTvCamaraPublicChannel', {
                channelUrl: publicChannelUrl.trim(),
                active: true,
            });
            const result = response.data || {};
            setPublicChannelState(current => ({ ...current, channelId: result.channelId, active: true }));
            setPublicChannelFeedback(`Canal salvo. ${result.added || 0} vídeo(s) novo(s) encontrado(s); ${result.scanned || 0} vídeo(s) recentes verificados.`);
            await fetchPublicChannelData();
        } catch (saveError) {
            setPublicChannelFeedback('');
            setError(saveError.message || 'Não foi possível salvar o canal público.');
        } finally {
            setSavingPublicChannel(false);
        }
    };

    const handleSyncPublicChannel = async () => {
        setSavingPublicChannel(true);
        setError('');
        setPublicChannelFeedback('Buscando publicações recentes no YouTube...');
        try {
            const response = await callFirebaseFunction('syncTvCamaraPublicChannel', {});
            const result = response.data || {};
            setPublicChannelFeedback(result.skipped
                ? 'A sincronização automática está desativada para este canal.'
                : `Sincronização concluída: ${result.added || 0} vídeo(s) novo(s), ${result.scanned || 0} verificado(s).`);
            await fetchPublicChannelData();
        } catch (syncError) {
            setPublicChannelFeedback('');
            setError(syncError.message || 'Não foi possível sincronizar o canal.');
        } finally {
            setSavingPublicChannel(false);
        }
    };

    useEffect(() => {
        fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [youtubeApiEndpoint]);

    const handleSyncPlaylist = async () => {
        setSyncingPlaylist(true);
        setPlaylistSyncFeedback('Consultando a mesma fonte de vídeos configurada para o aplicativo...');
        setError('');
        try {
            const result = await monitorEndpoint({ silent: true, fresh: true });
            if (!result) throw new Error('Não foi possível consultar a playlist oficial.');
            setPlaylistSyncFeedback(`Playlist consultada: ${result.videos.length} vídeo(s) retornado(s) pela fonte do aplicativo.`);
        } catch (syncError) {
            setPlaylistSyncFeedback('');
            setError(syncError.message || 'Não foi possível sincronizar a playlist.');
        } finally {
            setSyncingPlaylist(false);
        }
    };

    const handleAddVideo = async (event) => {
        event.preventDefault();
        const videoId = extractYoutubeVideoId(formData.url);

        if (!videoId) {
            alert('Informe uma URL ou ID válido do YouTube.');
            return;
        }

        try {
            const docRef = await addDoc(collection(firestore, tvCamaraPlaylistCollection), {
                videoId,
                url: `https://www.youtube.com/watch?v=${videoId}`,
                title: formData.title || 'Vídeo da TV Câmara',
                description: formData.description,
                thumbnailUrl: getYoutubeThumbnail(videoId),
                active: true,
                createdAt: serverTimestamp(),
                createdBy: auth.currentUser?.email || 'admin',
            });

            await registerYoutubeLog({
                functionId: 'playlistManualTvCamara',
                message: `Vídeo manual adicionado à playlist: ${formData.title || videoId}.`,
                details: {
                    action: 'add-video',
                    videoId,
                    videoDocId: docRef.id,
                },
            });

            setFormData({ url: '', title: '', description: '' });
            await fetchManualVideos();
            await fetchLogs();
            alert('Vídeo adicionado à playlist.');
        } catch (addError) {
            console.error('Erro ao adicionar vídeo:', addError);
            alert('Erro ao adicionar vídeo.');
        }
    };

    const handleToggleVideo = async (video) => {
        if (!video.id) return;
        const nextActive = video.active === false;
        await updateDoc(doc(firestore, tvCamaraPlaylistCollection, video.id), {
            active: nextActive,
            updatedAt: serverTimestamp(),
        });
        await registerYoutubeLog({
            functionId: 'playlistManualTvCamara',
            message: `Vídeo ${nextActive ? 'ativado' : 'ocultado'} na playlist manual: ${video.title || video.videoId}.`,
            details: {
                action: nextActive ? 'activate-video' : 'hide-video',
                videoId: video.videoId,
                videoDocId: video.id,
            },
        });
        fetchManualVideos();
        fetchLogs();
    };

    const handleDeleteVideo = async (video) => {
        if (!video.id) return;
        if (!window.confirm('Remover este vídeo da playlist manual?')) return;
        await deleteDoc(doc(firestore, tvCamaraPlaylistCollection, video.id));
        await registerYoutubeLog({
            functionId: 'playlistManualTvCamara',
            message: `Vídeo removido da playlist manual: ${video.title || video.videoId}.`,
            details: {
                action: 'delete-video',
                videoId: video.videoId,
                videoDocId: video.id,
            },
        });
        if (selectedVideo?.id === video.id) setSelectedVideo(null);
        fetchManualVideos();
        fetchLogs();
    };

    const handleGenerateOAuthUrl = async () => {
        setOauthLoading(true);
        setOauthAuthUrl('');
        setOauthResult('');
        setError('');

        try {
            const response = await requestFirebaseFunction('getYoutubeOAuthUrl', {
                method: 'POST',
                headers: await getAuthHeaders(),
                body: JSON.stringify({ source: 'admin-tv-camara' }),
            });
            const payload = await response.json().catch(() => ({}));

            if (!response.ok || payload?.ok === false) {
                throw new Error(payload?.error || `Falha HTTP ${response.status}`);
            }

            window.open(payload.authUrl, '_blank', 'noopener,noreferrer');
            setOauthAuthUrl(payload.authUrl || '');
            setOauthResult('Abrimos a autorização do Google em uma nova aba. Autorize a conta do canal e cole aqui a URL final iniciada por http://localhost/.');
            await refreshYoutubeLogs('all');
        } catch (oauthError) {
            console.error('Erro ao gerar URL OAuth YouTube:', oauthError);
            setOauthResult('');
            setError(oauthError.message || 'Não foi possível gerar a URL de autorização.');
        } finally {
            setOauthLoading(false);
        }
    };

    const handleUpdateRefreshToken = async () => {
        if (!oauthCallbackUrl.trim()) {
            setError('Cole a URL de retorno do Google para atualizar o refresh token.');
            return;
        }

        setOauthLoading(true);
        setOauthResult('');
        setError('');

        try {
            const response = await requestFirebaseFunction('updateYoutubeRefreshToken', {
                method: 'POST',
                headers: await getAuthHeaders(),
                body: JSON.stringify({
                    callbackUrl: oauthCallbackUrl.trim(),
                    source: 'admin-tv-camara',
                }),
            });
            const payload = await response.json().catch(() => ({}));

            if (!response.ok || payload?.ok === false) {
                throw new Error(payload?.error || `Falha HTTP ${response.status}`);
            }

            setOauthCallbackUrl('');
            setOauthAuthUrl('');
            setOauthResult('Refresh token atualizado com segurança no Secret Manager. As Functions passam a usar a nova credencial sem alterar arquivos de ambiente.');
            await refreshYoutubeLogs('all');
        } catch (oauthError) {
            console.error('Erro ao atualizar refresh token YouTube:', oauthError);
            setOauthResult('');
            setError(oauthError.message || 'Não foi possível atualizar o refresh token.');
        } finally {
            setOauthLoading(false);
        }
    };

    return (
        <div className="dashboard-layout">
            <AdminSidebar />
            <div className="dashboard-content admin-tv-camara-page">
                <header className="page-header-container">
                    <div className="header-title-section">
                        <h1>Admin TV Câmara</h1>
                        <p>Monitore as funções do YouTube e gerencie vídeos manuais da playlist.</p>
                    </div>
                    {activeTab === 'monitoring' && <div className="admin-balcao-header-actions">
                        <button
                            type="button"
                            onClick={handleSyncPlaylist}
                            className="admin-action-button"
                            disabled={syncingPlaylist || loading || monitoring}
                        >
                            <LiaSyncSolid />
                            <span className="admin-action-label">{syncingPlaylist ? 'Buscando vídeos...' : 'Buscar vídeos novos'}</span>
                        </button>
                        <button onClick={() => fetchData({ freshPlaylist: true })} className="admin-action-button action-refresh" disabled={loading || monitoring}>
                            <LiaSyncSolid />
                            <span className="admin-action-label">Atualizar</span>
                        </button>
                    </div>}
                </header>
                <nav className="admin-tv-camara-tabs" aria-label="Seções da TV Câmara">
                    <button type="button" className={activeTab === 'transcription' ? 'active' : ''} onClick={() => {
                        setActiveTab('transcription');
                        if (!endpointVideos.some(video => video.videoId === selectedVideo?.videoId)) {
                            setSelectedVideo(endpointVideos[0] || null);
                        }
                    }}>
                        <LiaMicrophoneSolid /> Transcrição de vídeos
                    </button>
                    <button type="button" className={activeTab === 'monitoring' ? 'active' : ''} onClick={() => setActiveTab('monitoring')}>
                        <LiaTvSolid /> Monitoramento
                    </button>
                    <button type="button" className={activeTab === 'public-channel' ? 'active' : ''} onClick={() => setActiveTab('public-channel')}>
                        <LiaLinkSolid /> Canal público
                    </button>
                </nav>
                {playlistSyncFeedback && <p className="admin-tv-camara-settings-feedback" role="status">{playlistSyncFeedback}</p>}
                {activeTab === 'monitoring' && <section className="admin-tv-camara-metrics">
                    <article>
                        <span>Playlist manual</span>
                        <strong>{manualVideos.length}</strong>
                    </article>
                    {logsByFunction.map(youtubeFunction => (
                        <article key={youtubeFunction.id}>
                            <span>{youtubeFunction.label}</span>
                            <strong>{youtubeFunction.lastLog?.status === 'error' ? 'Erro' : youtubeFunction.lastLog?.status === 'success' ? 'OK' : youtubeFunction.id === 'listarVideosTvCamara' ? endpointVideos.length : youtubeFunction.totalLogs}</strong>
                            <small>{youtubeFunction.description}</small>
                        </article>
                    ))}
                    <article>
                        <span>Total exibido no portal</span>
                        <strong>{mergedVideos.length}</strong>
                    </article>
                    <article>
                        <span>Visualizações no YouTube</span>
                        <strong>{endpointVideos.some(video => Number.isFinite(video.viewCount))
                            ? endpointVideos.reduce((total, video) => total + (Number(video.viewCount) || 0), 0).toLocaleString('pt-BR')
                            : '—'}</strong>
                        <small>Total dos vídeos da playlist com estatísticas disponíveis.</small>
                    </article>
                </section>}

                {error && <div className="error-message-inline">{error}</div>}

                <main className="admin-tv-camara-grid">
                    {activeTab === 'public-channel' && <>
                        <section className="data-card admin-tv-camara-oauth-card">
                            <div className="card-header">
                                <h3><LiaLinkSolid /> Canal público do YouTube</h3>
                                <span>{publicChannelState?.active ? 'Sincronização ativa' : 'Sem canal configurado'}</span>
                            </div>
                            <p>Informe o link público do canal da Câmara ou o ID iniciado por <code>UC</code>. A leitura usa o feed público do YouTube: não solicita login, senha nem autorização da conta do canal.</p>
                            <form onSubmit={handleSavePublicChannel} className="admin-tv-camara-form">
                                <div className="form-group">
                                    <label htmlFor="tv-camara-public-channel-url">Link do canal ou ID</label>
                                    <input
                                        id="tv-camara-public-channel-url"
                                        className="form-input"
                                        value={publicChannelUrl}
                                        onChange={event => setPublicChannelUrl(event.target.value)}
                                        placeholder="https://www.youtube.com/@CanalDaCamara ou UC..."
                                        maxLength={500}
                                    />
                                </div>
                                <div className="admin-tv-camara-header-actions">
                                    <button className="btn-primary" type="submit" disabled={savingPublicChannel}>
                                        <LiaLinkSolid /> {savingPublicChannel ? 'Salvando...' : 'Salvar canal e buscar vídeos'}
                                    </button>
                                    <button className="btn-secondary" type="button" onClick={handleSyncPublicChannel} disabled={savingPublicChannel || !publicChannelState?.channelId}>
                                        <LiaSyncSolid /> Sincronizar agora
                                    </button>
                                </div>
                            </form>
                            {publicChannelState?.channelId && <p className="admin-tv-camara-playlist-source">Canal conectado: <code>{publicChannelState.channelId}</code> · a busca automática ocorre a cada 15 minutos.</p>}
                            {publicChannelState?.lastSyncError && <div className="error-message-inline">Último erro de sincronização: {publicChannelState.lastSyncError}</div>}
                            {publicChannelFeedback && <p className="admin-tv-camara-settings-feedback" role="status">{publicChannelFeedback}</p>}
                        </section>
                        <section className="data-card admin-tv-camara-list-card">
                            <div className="card-header">
                                <h3>Vídeos encontrados automaticamente</h3>
                                <span>{publicChannelVideos.length} vídeo(s)</span>
                            </div>
                            <p className="admin-tv-camara-playlist-source">Os novos vídeos são gravados no Firestore e ficam disponíveis na lista da TV Câmara do portal e do aplicativo.</p>
                            <div className="admin-tv-camara-video-list">
                                {publicChannelVideos.map(video => (
                                    <article key={video.videoId} className={selectedVideo?.videoId === video.videoId ? 'selected' : ''}>
                                        <button type="button" className="admin-tv-camara-video-main" onClick={() => setSelectedVideo(video)}>
                                            <img src={video.thumbnailUrl || getYoutubeThumbnail(video.videoId)} alt="" />
                                            <span><strong>{video.title}</strong><small>YouTube · {formatVideoDate(video.publishedAt)}</small></span>
                                        </button>
                                        <div className="admin-tv-camara-video-actions">
                                            <a className="btn-secondary" href={`https://www.youtube.com/watch?v=${video.videoId}`} target="_blank" rel="noopener noreferrer"><LiaExternalLinkAltSolid /> Abrir</a>
                                        </div>
                                    </article>
                                ))}
                                {!loading && publicChannelVideos.length === 0 && <p>Nenhum vídeo novo encontrado. Configure o link do canal e salve para iniciar a busca.</p>}
                            </div>
                        </section>
                    </>}
                    {activeTab === 'transcription' && <section className="data-card admin-tv-camara-transcription-card">
                        <div className="card-header">
                            <h3><LiaMicrophoneSolid /> Transcrever sessão</h3>
                            <span>YouTube · legenda oficial</span>
                        </div>
                        <p className="admin-tv-camara-transcription-help">A transcrição usa as faixas de legenda publicadas ou automáticas do YouTube, acessadas pelo OAuth do canal configurado neste portal. O texto e o histórico do processamento ficam no Firestore do projeto.</p>
                        <form className="admin-tv-camara-transcription-form" onSubmit={handleTranscribeYoutube}>
                            <label htmlFor="tv-camara-transcription-video">Vídeo da playlist</label>
                            <div className="admin-tv-camara-transcription-entry">
                                <select
                                    id="tv-camara-transcription-video"
                                    value={transcriptionVideoId}
                                    onChange={event => {
                                        const videoId = event.target.value;
                                        setTranscriptionVideoId(videoId);
                                        setSelectedVideo(endpointVideos.find(video => video.videoId === videoId) || null);
                                    }}
                                    disabled={transcriptionRunning}
                                >
                                    <option value="">{endpointVideos.length ? 'Selecione um vídeo da playlist do canal' : 'Nenhum vídeo disponível na playlist do canal'}</option>
                                    {endpointVideos.map(video => <option key={video.videoId} value={video.videoId}>{video.title}</option>)}
                                </select>
                                <button type="submit" className="btn-primary" disabled={transcriptionRunning || !transcriptionVideoId || !endpointVideos.some(video => video.videoId === transcriptionVideoId)}>
                                    <LiaMicrophoneSolid /> {transcriptionRunning ? 'Processando...' : 'Transcrever sessão'}
                                </button>
                            </div>
                            {transcriptionVideoId && <small className="admin-tv-camara-transcription-selected">{endpointVideos.find(video => video.videoId === transcriptionVideoId)?.title || ''}</small>}
                        </form>
                        {transcriptionStatus && <p className="admin-tv-camara-transcription-status" role="status">{transcriptionStatus}</p>}
                        {transcriptionError && <div className="error-message-inline" role="alert">{transcriptionError}</div>}
                        {transcriptionResult && <div className="admin-tv-camara-transcription-result">
                            <div className="admin-tv-camara-transcription-result-header">
                                <div><strong>Transcrição concluída</strong><small>Revise o texto antes de utilizá-lo em documentos oficiais.</small></div>
                                <button type="button" className="btn-secondary" onClick={handleCopyTranscription}><LiaCopySolid /> Copiar texto</button>
                            </div>
                            {transcriptionResult.language && <dl><div><dt>Idioma</dt><dd>{transcriptionResult.language}</dd></div></dl>}
                            <pre>{plainTextFromTranscript(transcriptionResult) || 'O processamento foi concluído, mas não retornou texto para exibição.'}</pre>
                        </div>}
                    </section>}
                    {activeTab === 'monitoring' && <section className="data-card admin-tv-camara-functions-card">
                        <div className="card-header">
                            <h3><LiaTvSolid /> Funções YouTube</h3>
                            <span>{youtubeFunctionCards.length} função(ões)</span>
                        </div>
                        <div className="admin-tv-camara-functions">
                            {youtubeFunctionCards.map(youtubeFunction => (
                                <article key={youtubeFunction.id}>
                                    <div>
                                        <strong>{youtubeFunction.name}</strong>
                                        <span>{youtubeFunction.description}</span>
                                        <small>{youtubeFunction.method || 'GET'} · {youtubeFunction.statusLabel || 'Disponível'} · {youtubeFunction.endpoint}</small>
                                    </div>
                                    {youtubeFunction.callable === false ? (
                                        <span className="admin-tv-camara-function-badge">{youtubeFunction.statusLabel || 'Automática'}</span>
                                    ) : (
                                        <button
                                            type="button"
                                            className="btn-primary"
                                            onClick={() => handleRunYoutubeFunction(youtubeFunction)}
                                            disabled={monitoring || runningFunctions[youtubeFunction.id]}
                                        >
                                            <LiaSyncSolid />
                                            {runningFunctions[youtubeFunction.id] || (monitoring && youtubeFunction.id === 'listarVideosTvCamara') ? 'Testando...' : 'Testar função'}
                                        </button>
                                    )}
                                </article>
                            ))}
                        </div>
                    </section>}

                    {activeTab === 'monitoring' && <section className="data-card admin-tv-camara-oauth-card">
                        <div className="card-header">
                            <h3><LiaKeySolid /> Renovar OAuth YouTube</h3>
                            <span>Seguro via Firebase</span>
                        </div>
                        <div className="admin-tv-camara-oauth-panel">
                            <div className="admin-tv-camara-oauth-copy">
                                <strong>Credenciais e token ficam protegidos no Secret Manager do Firebase.</strong>
                                <p>Configure a API key e o OAuth Client ID/Secret no Controle do Sistema, em Módulos e páginas &gt; TV Câmara. O refresh token é salvo após a autorização nesta tela. A transcrição exige os escopos <code>youtube</code> e <code>youtube.force-ssl</code>. Se a autorização anterior não incluiu esses acessos, remova “Portal de Serviços” das permissões da sua Conta Google, gere uma nova autorização, escolha a conta proprietária do canal, aceite os escopos e cole a URL de retorno. O Google também exige permissão de edição do vídeo para baixar a faixa de legendas.</p>
                            </div>
                            <div className="admin-tv-camara-oauth-actions">
                                <button
                                    type="button"
                                    className="btn-primary"
                                    onClick={handleGenerateOAuthUrl}
                                    disabled={oauthLoading}
                                >
                                    <LiaExternalLinkAltSolid />
                                    {oauthLoading ? 'Processando...' : 'Gerar URL de autorização'}
                                </button>
                                {oauthAuthUrl && (
                                    <a
                                        className="admin-tv-camara-oauth-link"
                                        href={oauthAuthUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        <LiaExternalLinkAltSolid />
                                        Abrir autorização manualmente
                                    </a>
                                )}
                                <label>
                                    URL de retorno do Google
                                    <textarea
                                        className="form-input"
                                        rows="3"
                                        value={oauthCallbackUrl}
                                        onChange={(event) => setOauthCallbackUrl(event.target.value)}
                                        placeholder="http://localhost/?code=4/0Adk...&scope=https://www.googleapis.com/auth/youtube.force-ssl"
                                    />
                                </label>
                                <button
                                    type="button"
                                    className="btn-secondary admin-tv-camara-token-button"
                                    onClick={handleUpdateRefreshToken}
                                    disabled={oauthLoading || !oauthCallbackUrl.trim()}
                                >
                                    <LiaLinkSolid />
                                    Atualizar refresh token no Firebase
                                </button>
                            </div>
                            {oauthResult && <div className="success-message-inline">{oauthResult}</div>}
                            <div className="admin-tv-camara-oauth-note">
                                <strong>Importante:</strong>
                                o portal confirma que o Google concedeu <code>youtube.force-ssl</code> antes de salvar. Se o erro persistir, confira os escopos informados pela Function e conecte uma conta com permissão de edição sobre o vídeo.
                            </div>
                        </div>
                    </section>}

                    {activeTab === 'monitoring' && <section className="data-card admin-tv-camara-form-card">
                        <div className="card-header"><h3><LiaPlusSolid /> Adicionar vídeo</h3></div>
                        <form onSubmit={handleAddVideo} className="admin-tv-camara-form">
                            <div className="form-group">
                                <label>URL ou ID do YouTube</label>
                                <input className="form-input" value={formData.url} onChange={(event) => setFormData(prev => ({ ...prev, url: event.target.value }))} placeholder="https://www.youtube.com/watch?v=..." />
                            </div>
                            <div className="form-group">
                                <label>Título</label>
                                <input className="form-input" value={formData.title} onChange={(event) => setFormData(prev => ({ ...prev, title: event.target.value }))} placeholder="Título exibido na playlist" />
                            </div>
                            <div className="form-group">
                                <label>Descrição</label>
                                <textarea className="form-input" rows="3" value={formData.description} onChange={(event) => setFormData(prev => ({ ...prev, description: event.target.value }))} />
                            </div>
                            <button className="btn-primary"><LiaPlusSolid /> Adicionar à playlist</button>
                        </form>
                    </section>}

                    {activeTab === 'transcription' && <section className="data-card admin-tv-camara-preview-card">
                        <div className="card-header"><h3><LiaPlayCircleSolid /> Preview</h3></div>
                        <div className="admin-tv-camara-preview">
                            {playerUrl ? (
                                <iframe title={selectedVideo?.title || 'TV Câmara'} src={playerUrl} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
                            ) : (
                                <div className="tv-camara-empty-state"><LiaTvSolid size={40} /><strong>Selecione um vídeo</strong></div>
                            )}
                        </div>
                        {selectedVideo && (
                            <div className="admin-tv-camara-selected">
                                <strong>{selectedVideo.title}</strong>
                                <span>{selectedVideo.source === 'manual' ? 'Playlist manual' : 'Função listarVideosTvCamara'} · {formatVideoDate(selectedVideo.publishedAt)}</span>
                                <a href={`https://www.youtube.com/watch?v=${selectedVideo.videoId}`} target="_blank" rel="noopener noreferrer" className="btn-secondary">
                                    <LiaExternalLinkAltSolid /> Abrir no YouTube
                                </a>
                            </div>
                        )}
                    </section>}

                    {activeTab === 'transcription' && <section className="data-card admin-tv-camara-list-card">
                        <div className="card-header">
                            <h3>Playlist do canal</h3>
                            <span>{endpointVideos.length} vídeo(s)</span>
                        </div>
                        <p className="admin-tv-camara-playlist-source">Fonte compartilhada com o aplicativo: <code>{youtubeApiEndpoint}</code></p>
                        <div className="admin-tv-camara-video-list">
                            {endpointVideos.map(video => (
                                <article key={video.videoId} className={selectedVideo?.videoId === video.videoId ? 'selected' : ''}>
                                    <button type="button" className="admin-tv-camara-video-main" onClick={() => {
                                        setSelectedVideo(video);
                                        setTranscriptionVideoId(video.videoId);
                                    }}>
                                        <img src={video.thumbnailUrl || getYoutubeThumbnail(video.videoId)} alt="" />
                                        <span>
                                            <strong>{video.title}</strong>
                                            <small>YouTube · {formatVideoDate(video.publishedAt)}{Number.isFinite(video.viewCount) ? ` · ${video.viewCount.toLocaleString('pt-BR')} visualizações` : ''}</small>
                                        </span>
                                    </button>
                                </article>
                            ))}
                            {!loading && endpointVideos.length === 0 && <p>Nenhum vídeo retornado pela playlist configurada em Controle do Sistema.</p>}
                        </div>
                    </section>}

                    {activeTab === 'monitoring' && <section className="data-card admin-tv-camara-list-card">
                        <div className="card-header">
                            <h3>Vídeos adicionados manualmente</h3>
                            <span>{manualVideos.length} vídeo(s)</span>
                        </div>
                        <div className="admin-tv-camara-video-list">
                            {manualVideos.map(video => (
                                <article key={video.id || video.videoId} className={selectedVideo?.videoId === video.videoId ? 'selected' : ''}>
                                    <button type="button" className="admin-tv-camara-video-main" onClick={() => setSelectedVideo(video)}>
                                        <img src={video.thumbnailUrl || getYoutubeThumbnail(video.videoId)} alt="" />
                                        <span><strong>{video.title}</strong><small>Adicionado manualmente · {formatVideoDate(video.publishedAt)}</small></span>
                                    </button>
                                    <div className="admin-tv-camara-video-actions">
                                        <button type="button" className="btn-secondary" onClick={() => handleToggleVideo(video)}>{video.active === false ? 'Ativar' : 'Ocultar'}</button>
                                        <button type="button" className="btn-danger" onClick={() => handleDeleteVideo(video)}><LiaTrashAltSolid /></button>
                                    </div>
                                </article>
                            ))}
                            {!loading && manualVideos.length === 0 && <p>Nenhum vídeo adicionado manualmente.</p>}
                        </div>
                    </section>}

                    {activeTab === 'monitoring' && <section className="data-card admin-tv-camara-logs-card">
                        <div className="card-header">
                            <h3>Logs das funções YouTube</h3>
                            <button type="button" className="btn-secondary" onClick={() => refreshYoutubeLogs(activeLogFunction)}><LiaSyncSolid /> Atualizar logs</button>
                        </div>
                        <div className="admin-tv-camara-log-filters">
                            <button type="button" className={activeLogFunction === 'all' ? 'active' : ''} onClick={() => setActiveLogFunction('all')}>
                                Todas
                            </button>
                            {youtubeFunctions.map(youtubeFunction => (
                                <button
                                    key={youtubeFunction.id}
                                    type="button"
                                    className={activeLogFunction === youtubeFunction.id ? 'active' : ''}
                                    onClick={() => setActiveLogFunction(youtubeFunction.id)}
                                >
                                    {youtubeFunction.name}
                                </button>
                            ))}
                        </div>
                        <div className="admin-tv-camara-logs">
                            {filteredLogs.map(log => (
                                <article key={log.id} className={log.status === 'error' ? 'error' : 'success'}>
                                    <span>{log.status === 'error' ? 'Erro' : 'Sucesso'}</span>
                                    <em>{log.functionLabel || log.functionName || 'listarVideosTvCamara'}</em>
                                    <strong>{log.message}</strong>
                                    <small>{formatLogDate(log.createdAt)} · {log.durationMs || 0}ms · {log.createdBy || 'admin'}</small>
                                </article>
                            ))}
                            {filteredLogs.length === 0 && <p>Nenhum log registrado para este filtro. Clique em Testar Função.</p>}
                        </div>
                    </section>}
                </main>
            </div>
        </div>
    );
};

export default AdminTvCamara;
