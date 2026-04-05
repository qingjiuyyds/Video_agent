const API_BASE = '';
const STORAGE_KEY = 'videogenagent.frontend.state.v6';
const TRANSITION_OPTIONS = [
    '??',
    '????',
    '????',
    '????',
    '????',
    '????',
    '????',
    '????',
    '????',
    '????',
    '????',
    '????',
    '????',
    '????',
    '????',
    '????',
    '????',
    '????',
    '????',
    '????',
    '????',
    '????',
    '????',
    '?????',
    '????'
];

const elements = {
    imageProvider: document.getElementById('imageProvider'),
    videoProvider: document.getElementById('videoProvider'),
    imageModel: document.getElementById('imageModel'),
    videoModel: document.getElementById('videoModel'),
    size: document.getElementById('size'),
    apiKey: document.getElementById('apiKey'),
    promptInput: document.getElementById('promptInput'),

    generateStoryboardBtn: document.getElementById('generateStoryboardBtn'),
    generateImagesBtn: document.getElementById('generateImagesBtn'),
    generateVideosBtn: document.getElementById('generateVideosBtn'),
    composeVideoBtn: document.getElementById('composeVideoBtn'),
    downloadBtn: document.getElementById('downloadBtn'),
    shareBtn: document.getElementById('shareBtn'),
    restartBtn: document.getElementById('restartBtn'),
    exportJsonBtn: document.getElementById('exportJsonBtn'),

    progressSection: document.getElementById('progressSection'),
    progressFill: document.getElementById('progressFill'),
    progressText: document.getElementById('progressText'),
    progressPercent: document.getElementById('progressPercent'),
    progressStageTag: document.getElementById('progressStageTag'),
    progressDetail: document.getElementById('progressDetail'),

    workflowSection: document.getElementById('workflowSection'),

    storyboardSection: document.getElementById('storyboardSection'),
    storyboardContent: document.getElementById('storyboardContent'),
    storyboardSummary: document.getElementById('storyboardSummary'),

    imagesSection: document.getElementById('imagesSection'),
    imagesContent: document.getElementById('imagesContent'),
    imageStats: document.getElementById('imageStats'),
    imageSummary: document.getElementById('imageSummary'),

    videosSection: document.getElementById('videosSection'),
    videosContent: document.getElementById('videosContent'),
    videoStats: document.getElementById('videoStats'),
    videoSummary: document.getElementById('videoSummary'),
    selectedVideoFrame: document.getElementById('selectedVideoFrame'),
    selectedVideoMeta: document.getElementById('selectedVideoMeta'),
    selectedVideoBadge: document.getElementById('selectedVideoBadge'),

    composeChainSection: document.getElementById('composeChainSection'),
    composeChainContent: document.getElementById('composeChainContent'),
    composeSummary: document.getElementById('composeSummary'),
    composeStatus: document.getElementById('composeStatus'),

    finalVideoSection: document.getElementById('finalVideoSection'),
    deliverySummary: document.getElementById('deliverySummary'),
    storageBadge: document.getElementById('storageBadge'),
    completedVideosMeta: document.getElementById('completedVideosMeta'),
    completedVideosFrame: document.getElementById('completedVideosFrame'),
    completedVideosList: document.getElementById('completedVideosList'),
    finalVideoMeta: document.getElementById('finalVideoMeta'),
    finalCompositionFrame: document.getElementById('finalCompositionFrame'),

    videoPreviewModal: document.getElementById('videoPreviewModal'),
    videoPreviewBackdrop: document.getElementById('videoPreviewBackdrop'),
    videoPreviewClose: document.getElementById('videoPreviewClose'),
    videoPreviewTitle: document.getElementById('videoPreviewTitle'),
    videoPreviewMeta: document.getElementById('videoPreviewMeta'),
    videoPreviewPlayer: document.getElementById('videoPreviewPlayer')
};

let currentState = createDefaultState();

function createDefaultState() {
    return {
        prompt: '',
        config: {
            image_provider: 'dashscope',
            video_provider: 'dashscope',
            model: 'qwen-image-max',
            size: '1664*928',
            video_model: 'wan2.6-i2v',
            api_key: ''
        },
        storyboard: [],
        stageStatus: {
            storyboard: 'pending',
            images: 'pending',
            videos: 'pending',
            compose: 'pending'
        },
        composeChain: {
            status: 'pending',
            savedAt: null,
            steps: [],
            output: null
        },
        finalVideo: null,
        selectedShotIndex: 0,
        lastSavedAt: null
    };
}

function init() {
    bindEvents();
    restorePersistedState();
    restoreFormFields();
    renderAll();
}

function bindEvents() {
    elements.generateStoryboardBtn.addEventListener('click', handleGenerateStoryboard);
    elements.generateImagesBtn.addEventListener('click', handleGenerateImages);
    elements.generateVideosBtn.addEventListener('click', handleGenerateVideos);
    elements.composeVideoBtn.addEventListener('click', handleComposeVideo);
    elements.downloadBtn.addEventListener('click', handleDownload);
    elements.shareBtn.addEventListener('click', handleShare);
    elements.restartBtn.addEventListener('click', handleRestart);
    elements.exportJsonBtn.addEventListener('click', handleExport);

    [
        elements.storyboardContent,
        elements.imagesContent,
        elements.videosContent,
        elements.completedVideosList,
        elements.composeChainContent
    ].forEach(container => {
        container.addEventListener('click', handleShotSelection);
    });

    [elements.storyboardContent, elements.composeChainContent].forEach(container => {
        container.addEventListener('change', handleTransitionChange);
    });

    [elements.imagesContent, elements.videosContent].forEach(container => {
        container.addEventListener('click', handleShotAssetAction);
    });

    elements.videosContent.addEventListener('mouseover', handleVideoCardHoverStart);
    elements.videosContent.addEventListener('mouseout', handleVideoCardHoverEnd);
    [
        elements.videosContent,
        elements.selectedVideoFrame,
        elements.completedVideosFrame,
        elements.finalCompositionFrame
    ].forEach(container => {
        container.addEventListener('click', handleVideoPreviewClick);
    });

    elements.videoPreviewClose.addEventListener('click', closeVideoPreviewModal);
    elements.videoPreviewBackdrop.addEventListener('click', closeVideoPreviewModal);
    document.addEventListener('keydown', handleVideoPreviewKeydown);
    elements.promptInput.addEventListener('input', handlePromptInputChange);
}

function restorePersistedState() {
    try {
        const savedState = localStorage.getItem(STORAGE_KEY);
        if (!savedState) {
            return;
        }

        currentState = normalizeState(JSON.parse(savedState));
        normalizeInterruptedState();
    } catch (error) {
        console.warn('鎭㈠鏈湴鐘舵€佸け璐?', error);
        currentState = createDefaultState();
    }
}

function normalizeState(rawState) {
    const defaultState = createDefaultState();
    const storyboard = Array.isArray(rawState?.storyboard)
        ? rawState.storyboard.map((shot, index) => normalizeShot(shot, index))
        : [];
    const persistedConfig = rawState?.config || {};

    return {
        ...defaultState,
        prompt: rawState?.prompt || '',
        config: {
            ...defaultState.config,
            ...persistedConfig,
            // Never restore API keys from local storage.
            api_key: ''
        },
        storyboard,
        stageStatus: {
            ...defaultState.stageStatus,
            ...(rawState?.stageStatus || {})
        },
        composeChain: {
            ...defaultState.composeChain,
            ...(rawState?.composeChain || {}),
            steps: Array.isArray(rawState?.composeChain?.steps)
                ? rawState.composeChain.steps.map((step, index) => normalizeComposeStep(step, index))
                : [],
            output: rawState?.composeChain?.output || null
        },
        finalVideo: rawState?.finalVideo || null,
        selectedShotIndex: Number.isInteger(rawState?.selectedShotIndex) ? rawState.selectedShotIndex : 0,
        lastSavedAt: rawState?.lastSavedAt || null
    };
}

function normalizeShot(rawShot, fallbackIndex) {
    return {
        index: Number.isInteger(rawShot?.index) ? rawShot.index : fallbackIndex,
        scene: rawShot?.scene || '',
        image_prompt: rawShot?.image_prompt || '',
        motion_prompt: rawShot?.motion_prompt || '',
        duration: Number.isFinite(rawShot?.duration) ? rawShot.duration : 4,
        camera_movement: rawShot?.camera_movement || 'static',
        image_url: rawShot?.image_url || '',
        image_status: rawShot?.image_status || 'pending',
        image_asset: rawShot?.image_asset || null,
        image_error: rawShot?.image_error || '',
        video_url: rawShot?.video_url || '',
        video_status: rawShot?.video_status || 'pending',
        video_asset: rawShot?.video_asset || null,
        video_error: rawShot?.video_error || '',
        transition: rawShot?.transition || '纭垏'
    };
}

function normalizeComposeStep(rawStep, fallbackIndex) {
    return {
        id: rawStep?.id || `compose-step-${fallbackIndex + 1}`,
        order: Number.isFinite(rawStep?.order) ? rawStep.order : fallbackIndex + 1,
        shotIndex: Number.isInteger(rawStep?.shotIndex) ? rawStep.shotIndex : fallbackIndex,
        scene: rawStep?.scene || '',
        duration: Number.isFinite(rawStep?.duration) ? rawStep.duration : 4,
        transition: rawStep?.transition || '纭垏',
        sourceImageUrl: rawStep?.sourceImageUrl || '',
        sourceVideoUrl: rawStep?.sourceVideoUrl || '',
        status: rawStep?.status || 'pending'
    };
}

function normalizeInterruptedState() {
    currentState.storyboard = currentState.storyboard.map((shot, index) => ({
        ...normalizeShot(shot, index),
        image_status: shot.image_status === 'generating' ? 'pending' : shot.image_status,
        video_status: shot.video_status === 'generating' ? 'pending' : shot.video_status
    }));

    migrateLegacyMockAssets();
    migrateVideoPostersToSourceImages();
    migrateFinalVideoPosterToStoryboard();

    if (Array.isArray(currentState.composeChain.steps)) {
        currentState.composeChain.steps = currentState.composeChain.steps.map((step, index) => ({
            ...normalizeComposeStep(step, index),
            status: step.status === 'merging' ? 'ready' : step.status
        }));
    }

    if (currentState.composeChain.status === 'processing' && !currentState.finalVideo) {
        currentState.composeChain.status = 'ready';
    }

    if (!currentState.storyboard.length) {
        currentState = createDefaultState();
        return;
    }

    if (!currentState.composeChain.steps.length && countCompletedVideos() > 0) {
        currentState.composeChain = buildComposeChainFromStoryboard();
    }

    currentState.selectedShotIndex = clampSelectedShotIndex();
    recalculateStageStatus();
}

function migrateLegacyMockAssets() {
    currentState.storyboard = currentState.storyboard.map((shot, index) => {
        const normalizedShot = normalizeShot(shot, index);
        const imageAsset = normalizedShot.image_asset || null;
        const videoAsset = normalizedShot.video_asset || null;

        if (normalizedShot.image_status === 'completed' && shouldRefreshMockAsset(imageAsset, normalizedShot.image_url)) {
            normalizedShot.image_url = createShotArtwork(normalizedShot, 'image');
            normalizedShot.image_asset = {
                ...(imageAsset || {}),
                type: 'storyboard-image',
                provider: 'mock',
                mock_version: 2
            };
        }

        if (normalizedShot.video_status === 'completed' && shouldRefreshMockAsset(videoAsset, videoAsset?.poster || normalizedShot.image_url)) {
            normalizedShot.video_asset = {
                ...(videoAsset || {}),
                type: 'storyboard-video',
                poster: createShotArtwork(normalizedShot, 'video'),
                provider: 'mock',
                mock_version: 2
            };
        }

        return normalizedShot;
    });
}

function migrateVideoPostersToSourceImages() {
    currentState.storyboard = currentState.storyboard.map((shot, index) => {
        const normalizedShot = normalizeShot(shot, index);
        const videoAsset = normalizedShot.video_asset || null;

        if (
            normalizedShot.video_status === 'completed' &&
            normalizedShot.image_url &&
            shouldUseSourceImageAsVideoPoster(videoAsset)
        ) {
            normalizedShot.video_asset = {
                ...(videoAsset || {}),
                type: 'storyboard-video',
                poster: normalizedShot.image_url,
                poster_source: 'image',
                mock_version: 3
            };
        }

        return normalizedShot;
    });
}

function migrateFinalVideoPosterToStoryboard() {
    if (!currentState.finalVideo) {
        return;
    }

    if (shouldUseStoryboardPosterForFinalVideo(currentState.finalVideo.poster)) {
        currentState.finalVideo = {
            ...currentState.finalVideo,
            poster: createFinalVideoPosterFromStoryboard(),
            poster_source: 'storyboard',
            mock_version: 2
        };
    }
}

function shouldRefreshMockAsset(asset, url) {
    if (!url || !String(url).startsWith('data:image/svg+xml')) {
        return false;
    }

    return !asset || !asset.mock_version || asset.mock_version < 2;
}

function shouldUseSourceImageAsVideoPoster(asset) {
    if (!asset) {
        return true;
    }

    if (asset.poster_source === 'image') {
        return false;
    }

    if (!asset.poster) {
        return true;
    }

    return String(asset.poster).startsWith('data:image/svg+xml');
}

function shouldUseStoryboardPosterForFinalVideo(url) {
    if (!url) {
        return true;
    }

    return String(url).startsWith('data:image/svg+xml');
}

function restoreFormFields() {
    elements.promptInput.value = currentState.prompt || '';
    elements.imageProvider.value = currentState.config.image_provider || 'dashscope';
    elements.videoProvider.value = currentState.config.video_provider || 'dashscope';
    elements.imageModel.value = currentState.config.model || 'qwen-image-max';
    elements.videoModel.value = currentState.config.video_model || 'wan2.6-i2v';
    elements.size.value = currentState.config.size || '1664*928';
    elements.apiKey.value = '';
}

function syncConfigFromForm() {
    currentState.config = {
        ...currentState.config,
        image_provider: elements.imageProvider.value,
        video_provider: elements.videoProvider.value,
        model: elements.imageModel.value,
        size: elements.size.value,
        video_model: elements.videoModel.value,
        api_key: elements.apiKey.value.trim()
    };
}

function recalculateStageStatus() {
    if (!currentState.storyboard.length) {
        currentState.stageStatus = createDefaultState().stageStatus;
        return;
    }

    const totalShots = currentState.storyboard.length;
    const completedImages = countActualImages();
    const completedVideos = countCompletedVideos();
    const failedImages = countImageErrors();
    const failedVideos = countVideoErrors();

    currentState.stageStatus.storyboard = 'completed';
    currentState.stageStatus.images = failedImages > 0
        ? 'error'
        : completedImages === 0
            ? 'pending'
            : completedImages === totalShots
                ? 'completed'
                : 'pending';

    currentState.stageStatus.videos = failedVideos > 0
        ? 'error'
        : completedVideos === 0
            ? 'pending'
            : completedVideos === totalShots
                ? 'completed'
                : 'pending';

    currentState.stageStatus.compose = currentState.finalVideo
        ? 'completed'
        : currentState.composeChain.steps.length > 0
            ? 'pending'
            : 'pending';
}

function persistState() {
    currentState.lastSavedAt = new Date().toISOString();
    const stateToPersist = {
        ...currentState,
        config: {
            ...currentState.config,
            api_key: ''
        }
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToPersist));
    updateStorageBadge();
}

function clampSelectedShotIndex() {
    if (!currentState.storyboard.length) {
        return 0;
    }

    const maxIndex = currentState.storyboard.length - 1;
    const index = Number.isInteger(currentState.selectedShotIndex) ? currentState.selectedShotIndex : 0;
    return Math.min(Math.max(index, 0), maxIndex);
}

function getSelectedShot() {
    if (!currentState.storyboard.length) {
        return null;
    }

    currentState.selectedShotIndex = clampSelectedShotIndex();
    return currentState.storyboard[currentState.selectedShotIndex];
}

function getCompletedShots() {
    return currentState.storyboard.filter(shot => shot.video_status === 'completed');
}

function countStoryboardShots(predicate) {
    return currentState.storyboard.filter(predicate).length;
}

function getCurrentPromptInput() {
    return (elements.promptInput.value || '').trim();
}

function isPromptDirty() {
    const currentPrompt = getCurrentPromptInput();
    if (!currentPrompt) {
        return false;
    }

    return currentPrompt !== (currentState.prompt || '').trim();
}

function getShotByIndex(shotIndex) {
    return currentState.storyboard.find(shot => shot.index === shotIndex) || null;
}

function isActualImageReady(shot) {
    return shot.image_status === 'completed' && shot.image_asset?.provider !== 'mock' && Boolean(shot.image_url);
}

function resetFinalCompositionState() {
    currentState.finalVideo = null;
    currentState.composeChain = buildComposeChainFromStoryboard();
    currentState.stageStatus.compose = 'pending';
}

function invalidateShotVideo(shotIndex) {
    const shot = getShotByIndex(shotIndex);
    if (!shot) {
        return;
    }

    shot.video_url = '';
    shot.video_status = 'pending';
    shot.video_asset = null;
    shot.video_error = '';
    resetFinalCompositionState();
}

async function generateImageForShot(shotIndex, options = {}) {
    const { showProgress = false, progressLabel = '', queueDetail = '' } = options;
    const shot = getShotByIndex(shotIndex);
    if (!shot) {
        throw new Error(`镜头 ${shotIndex + 1} 不存在`);
    }

    if (isPromptDirty()) {
        throw new Error('你已经修改了提示词，请先重新生成分镜脚本。');
    }

    syncConfigFromForm();
    shot.image_status = 'generating';
    shot.image_error = '';
    currentState.selectedShotIndex = shot.index;
    currentState.stageStatus.images = 'processing';
    persistState();
    renderAll();

    if (showProgress) {
        updateProgress(
            0,
            '????????...',
            queueDetail || `?? ${shot.index + 1} ???? ${currentState.config.model} ???`,
            '????'
        );
    }

    const generated = await postJson('/api/image/generate', {
        shot_index: shot.index,
        provider: currentState.config.image_provider,
        prompt: shot.image_prompt,
        model: currentState.config.model,
        size: currentState.config.size,
        api_key: currentState.config.api_key
    });

    shot.image_url = generated.data.image_url;
    invalidateShotVideo(shotIndex);
    shot.image_asset = {
        type: 'storyboard-image',
        generated_at: new Date().toISOString(),
        model: generated.data.model || currentState.config.model,
        size: currentState.config.size,
        provider: generated.data.provider || currentState.config.image_provider
    };
    shot.image_status = 'completed';
    shot.image_error = '';
    persistState();
    renderAll();
}

async function generateVideoForShot(shotIndex, options = {}) {
    const { showProgress = false, queueDetail = '' } = options;
    const shot = getShotByIndex(shotIndex);
    if (!shot) {
        throw new Error(`?? ${shotIndex + 1} ???`);
    }

    if (isPromptDirty()) {
        throw new Error('?????????????????????');
    }
    if (!isActualImageReady(shot)) {
        throw new Error('???????????????');
    }

    syncConfigFromForm();
    shot.video_status = 'generating';
    shot.video_error = '';
    currentState.selectedShotIndex = shot.index;
    currentState.stageStatus.videos = 'processing';
    persistState();
    renderAll();

    if (showProgress) {
        updateProgress(
            0,
            '????????...',
            queueDetail || `?? ${shot.index + 1} ???? ${currentState.config.video_model} ?????`,
            '????'
        );
    }

    const videoPrompt = buildShotVideoPrompt(shot);
    const generated = await postJson('/api/video/generate', {
        shot_index: shot.index,
        provider: currentState.config.video_provider,
        prompt: videoPrompt,
        img_url: shot.image_url,
        model: resolveVideoModel(currentState.config.video_model),
        resolution: '720P',
        duration: shot.duration,
        prompt_extend: true,
        audio: false,
        shot_type: 'multi',
        api_key: currentState.config.api_key
    });

    resetFinalCompositionState();
    shot.video_url = generated.data.video_url;
    shot.video_asset = {
        type: 'storyboard-video',
        generated_at: new Date().toISOString(),
        model: generated.data.model || currentState.config.video_model,
        poster: shot.image_url || createShotArtwork(shot, 'video'),
        poster_source: shot.image_url ? 'image' : 'mock',
        task_id: generated.data.task_id,
        provider: generated.data.provider || currentState.config.video_provider,
        resolution: generated.data.resolution || '720P',
        mock_version: 4
    };
    shot.video_status = 'completed';
    shot.video_error = '';
    currentState.composeChain = buildComposeChainFromStoryboard();
    persistState();
    renderAll();
}

function countCompletedImages() {
    return countStoryboardShots(shot => shot.image_status === 'completed');
}

function countActualImages() {
    return countStoryboardShots(isActualImageReady);
}

function countMockImages() {
    return countStoryboardShots(shot => shot.image_status === 'completed' && shot.image_asset?.provider === 'mock');
}

function countCompletedVideos() {
    return countStoryboardShots(shot => shot.video_status === 'completed');
}

function countImageErrors() {
    return countStoryboardShots(shot => shot.image_status === 'error');
}

function countVideoErrors() {
    return countStoryboardShots(shot => shot.video_status === 'error');
}

function countBatchImageCandidates() {
    return currentState.storyboard.filter(shouldBatchGenerateImageForShot).length;
}

function countBatchVideoCandidates() {
    return currentState.storyboard.filter(shouldBatchGenerateVideoForShot).length;
}

function shouldBatchGenerateImageForShot(shot) {
    return !isActualImageReady(shot);
}

function shouldBatchGenerateVideoForShot(shot) {
    return isActualImageReady(shot) && shot.video_status !== 'completed';
}

function applyShotActionError(shotIndex, mediaType, message) {
    const shot = getShotByIndex(shotIndex);
    if (!shot) {
        return;
    }

    if (mediaType === 'image') {
        shot.image_status = 'error';
        shot.image_error = message;
        return;
    }

    shot.video_status = 'error';
    shot.video_error = message;
}

async function runBatchGeneration({
    stageKey,
    stageTag,
    progressTitle,
    initialDetail,
    targetShots,
    queueProgressText,
    generateShot,
    mediaType,
    delayMs,
    afterBatch,
    sectionElement,
    failureActionLabel
}) {
    currentState.stageStatus[stageKey] = 'processing';
    showProgress(progressTitle, 0, initialDetail, stageTag);
    persistState();
    renderAll();

    let successCount = 0;
    const failedShots = [];

    for (let i = 0; i < targetShots.length; i += 1) {
        const shot = targetShots[i];
        const progress = Math.round((i / targetShots.length) * 100);

        updateProgress(
            progress,
            progressTitle,
            queueProgressText(shot, i, targetShots.length),
            stageTag
        );

        try {
            await generateShot(shot, i, targetShots.length);
            successCount += 1;
        } catch (error) {
            applyShotActionError(shot.index, mediaType, error.message);
            failedShots.push(shot.index + 1);
            persistState();
            renderAll();
        }

        if (i < targetShots.length - 1) {
            await sleep(delayMs);
        }
    }

    if (typeof afterBatch === 'function') {
        afterBatch();
    }

    recalculateStageStatus();
    persistState();
    renderAll();
    hideProgress();

    if (sectionElement) {
        sectionElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    if (failedShots.length) {
        alert(
            `${stageTag}生成完成：成功 ${successCount} ${mediaType === 'image' ? '张' : '条'}，失败 ${failedShots.length} ${mediaType === 'image' ? '张' : '条'}。\n\n` +
            `失败镜头：${failedShots.map(index => `镜头 ${index}`).join('、')}\n` +
            `你可以直接在对应${stageTag === '分镜图片' ? '图片' : '视频'}卡片下点击“${failureActionLabel}”。`
        );
    }
}

async function runSingleShotGeneration({
    shotIndex,
    mediaType,
    progressTitle,
    progressDetail,
    stageTag,
    generateShot
}) {
    showProgress(progressTitle, 0, progressDetail, stageTag);

    try {
        await generateShot();
        recalculateStageStatus();
        persistState();
        renderAll();
        hideProgress();
    } catch (error) {
        applyShotActionError(shotIndex, mediaType, error.message);
        recalculateStageStatus();
        persistState();
        renderAll();
        hideProgress();
        alert(`?? ${shotIndex + 1} ????: ${error.message}`);
    }
}

function resetVideoGenerationState() {
    currentState.storyboard = currentState.storyboard.map((shot, index) => ({
        ...normalizeShot(shot, index),
        video_url: '',
        video_status: 'pending',
        video_asset: null
    }));
    currentState.composeChain = {
        status: 'pending',
        savedAt: null,
        steps: [],
        output: null
    };
    currentState.finalVideo = null;
    currentState.stageStatus.videos = 'pending';
    currentState.stageStatus.compose = 'pending';
    currentState.selectedShotIndex = clampSelectedShotIndex();
}

function renderAll() {
    const hasWorkflow = currentState.storyboard.length > 0;
    elements.workflowSection.classList.toggle('hidden', !hasWorkflow);

    refreshWorkflowStages();
    renderStoryboard();
    renderImages();
    renderVideos();
    renderComposeChain();
    renderDeliveryCenter();
    refreshActionButtons();
    updateStorageBadge();
}

function refreshWorkflowStages() {
    ['storyboard', 'images', 'videos', 'compose'].forEach(stage => {
        updateWorkflowStage(stage, currentState.stageStatus[stage] || 'pending');
    });
}

function updateWorkflowStage(stage, status) {
    const stageElement = document.querySelector(`.workflow-stage[data-stage="${stage}"]`);
    if (!stageElement) {
        return;
    }

    stageElement.classList.remove('pending', 'processing', 'completed', 'error');
    stageElement.classList.add(status);

    const statusElement = stageElement.querySelector('.workflow-stage-status');
    statusElement.textContent = getWorkflowStatusText(status);
}

function getWorkflowStatusText(status) {
    const statusTexts = {
        pending: '待开始',
        processing: '处理中',
        completed: '已完成',
        error: '失败'
    };

    return statusTexts[status] || status;
}

async function handleGenerateStoryboard() {
    const prompt = elements.promptInput.value.trim();

    if (!prompt) {
        alert('请输入视频描述');
        return;
    }

    currentState = createDefaultState();
    currentState.prompt = prompt;
    syncConfigFromForm();
    currentState.stageStatus.storyboard = 'processing';

    showProgress(
        '正在解析镜头需求...',
        5,
        '先拆解视频描述，再为每个镜头补全图片 Prompt 和运动 Prompt。',
        '分镜脚本'
    );
    persistState();
    renderAll();

    try {
        const parseResult = await postJson('/api/parse', { prompt });
        const shots = Array.isArray(parseResult.data?.shots) ? parseResult.data.shots : [];

        if (!shots.length) {
            throw new Error('没有解析出有效的分镜镜头');
        }

        updateProgress(
            20,
            '正在补全分镜提示词...',
            `共 ${shots.length} 个镜头，开始逐个补全图片与运动提示词。`,
            '分镜脚本'
        );

        const storyboard = [];
        for (let i = 0; i < shots.length; i += 1) {
            const shot = shots[i];
            let optimizedData = null;

            try {
                const optimized = await postJson('/api/optimize', {
                    shot,
                    style: parseResult.data?.style || 'realistic',
                    model: currentState.config.model,
                    original_prompt: currentState.prompt
                });
                optimizedData = optimized.data;
            } catch (error) {
                console.warn(`镜头 ${i + 1} 的 Prompt 优化失败，使用前端兜底文案。`, error);
            }

            storyboard.push(normalizeShot({
                index: i,
                scene: shot.scene,
                image_prompt: optimizedData?.image_prompt || createFallbackImagePrompt(shot, parseResult.data?.style || 'realistic'),
                motion_prompt: optimizedData?.motion_prompt || createFallbackMotionPrompt(shot.camera_movement),
                duration: shot.duration,
                camera_movement: shot.camera_movement,
                transition: i === shots.length - 1 ? '鏀跺熬鍋滅暀' : '纭垏'
            }, i));

            updateProgress(
                20 + Math.round(((i + 1) / shots.length) * 80),
                '正在补全分镜提示词...',
                `镜头 ${i + 1}/${shots.length} 已准备完成。`,
                '分镜脚本'
            );
        }

        currentState.storyboard = storyboard;
        currentState.selectedShotIndex = 0;
        currentState.stageStatus.storyboard = 'completed';
        currentState.stageStatus.images = 'pending';
        currentState.stageStatus.videos = 'pending';
        currentState.stageStatus.compose = 'pending';

        persistState();
        renderAll();
        hideProgress();

        elements.storyboardSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (error) {
        console.error('生成分镜脚本失败:', error);
        currentState.stageStatus.storyboard = 'error';
        persistState();
        renderAll();
        hideProgress();
        alert(`生成分镜脚本失败: ${error.message}`);
    }
}

async function handleGenerateImages() {
    if (!currentState.storyboard.length) {
        alert('请先生成分镜脚本');
        return;
    }

    if (isPromptDirty()) {
        alert('你已经修改了提示词，请先重新生成分镜脚本，再生成分镜图片。');
        return;
    }

    syncConfigFromForm();
    const targetShots = currentState.storyboard.filter(shouldBatchGenerateImageForShot);
    if (!targetShots.length) {
        alert('当前没有待生成的分镜图片。单张不满意时，请直接在对应图片卡片下点击重新生成。');
        return;
    }

    await runBatchGeneration({
        stageKey: 'images',
        stageTag: '分镜图片',
        progressTitle: '正在生成分镜图片...',
        initialDetail: '系统会按顺序逐张生成未完成的分镜图片，避免短时间内集中请求堵塞接口。',
        targetShots,
        queueProgressText: (shot, index, total) => `镜头 ${shot.index + 1} 正在排队生成 (${index + 1}/${total})。`,
        generateShot: shot => generateImageForShot(shot.index, {
            showProgress: true,
            queueDetail: `镜头 ${shot.index + 1}/${currentState.storyboard.length} 正在调用 ${currentState.config.model} 生图。`
        }),
        mediaType: 'image',
        delayMs: 1600,
        sectionElement: elements.imagesSection,
        failureActionLabel: '重新生成图片'
    });
}

async function handleGenerateVideos() {
    if (!currentState.storyboard.length) {
        alert('请先生成分镜脚本');
        return;
    }

    if (isPromptDirty()) {
        alert('你已经修改了提示词，请先重新生成分镜脚本，再生成分镜视频。');
        return;
    }

    if (countActualImages() !== currentState.storyboard.length) {
        alert('请先完成分镜图片生成，再生成分镜视频');
        return;
    }

    syncConfigFromForm();
    const targetShots = currentState.storyboard.filter(shouldBatchGenerateVideoForShot);
    if (!targetShots.length) {
        alert('当前没有待生成的分镜视频。单条不满意时，请直接在对应视频卡片下点击重新生成。');
        return;
    }

    await runBatchGeneration({
        stageKey: 'videos',
        stageTag: '分镜视频',
        progressTitle: '正在生成分镜视频...',
        initialDetail: '系统会按顺序逐条生成未完成的分镜视频，避免同时并发占满接口。',
        targetShots,
        queueProgressText: (shot, index, total) => `镜头 ${shot.index + 1} 正在排队生成 (${index + 1}/${total})。`,
        generateShot: shot => generateVideoForShot(shot.index, {
            showProgress: true,
            queueDetail: `镜头 ${shot.index + 1}/${currentState.storyboard.length} 正在调用 ${currentState.config.video_model} 图生视频。`
        }),
        mediaType: 'video',
        delayMs: 1800,
        afterBatch: () => {
            currentState.composeChain = buildComposeChainFromStoryboard();
        },
        sectionElement: elements.videosSection,
        failureActionLabel: '??????'
    });
}

async function handleComposeVideo() {
    if (isPromptDirty()) {
        alert('你已经修改了提示词，请先重新生成分镜脚本，再合成完整视频。');
        return;
    }

    if (countCompletedVideos() !== currentState.storyboard.length) {
        alert('请先完成所有分镜视频生成');
        return;
    }

    if (!currentState.composeChain.steps.length) {
        currentState.composeChain = buildComposeChainFromStoryboard();
    }

    currentState.stageStatus.compose = 'processing';
    currentState.composeChain.status = 'processing';
    currentState.composeChain.savedAt = new Date().toISOString();
    currentState.composeChain.output = null;
    currentState.finalVideo = null;
    currentState.composeChain.steps = currentState.composeChain.steps.map(step => ({
        ...step,
        status: 'ready'
    }));

    showProgress(
        '正在合成完整视频...',
        0,
        '系统会按链路顺序把分镜视频依次写入最终成片。',
        '视频合成'
    );
    persistState();
    renderAll();

    try {
        const createdTask = await postJson('/api/video/compose', {
            shots: currentState.storyboard.map(shot => ({
                index: shot.index,
                scene: shot.scene,
                duration: shot.duration,
                video_url: shot.video_url,
                transition: shot.transition
            }))
        });
        const taskId = createdTask.data.task_id;
        currentState.composeChain.taskId = taskId;
        persistState();
        renderAll();

        const taskData = await waitForComposeTask(taskId);
        const completedAt = taskData.completed_at || new Date().toISOString();
        const totalDuration = currentState.storyboard.reduce((sum, shot) => sum + shot.duration, 0);
        const finalVideoUrl = taskData.final_video_url;

        currentState.finalVideo = {
            title: '最终合成视频',
            url: finalVideoUrl,
            poster: createFinalVideoPosterFromStoryboard(),
            poster_source: 'storyboard',
            duration: totalDuration,
            shots: currentState.storyboard.length,
            completed_at: completedAt,
            share_url: taskData.share_url
                ? new URL(taskData.share_url, window.location.origin).href
                : new URL(finalVideoUrl, window.location.origin).href,
            provider: 'local-compose',
            task_id: taskId
        };

        currentState.composeChain.status = 'completed';
        currentState.composeChain.savedAt = completedAt;
        currentState.composeChain.output = {
            ...currentState.finalVideo
        };
        currentState.stageStatus.compose = 'completed';
        currentState.composeChain.steps = currentState.composeChain.steps.map(step => ({
            ...step,
            status: 'completed'
        }));

        persistState();
        renderAll();
        hideProgress();

        elements.finalVideoSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (error) {
        console.error('??????:', error);
        currentState.stageStatus.compose = 'error';
        currentState.composeChain.status = 'ready';
        persistState();
        renderAll();
        hideProgress();
        alert(`??????: ${error.message}`);
    }
}

function buildComposeChainFromStoryboard() {
    const completedVideos = countCompletedVideos();

    return {
        status: currentState.finalVideo ? 'completed' : completedVideos > 0 ? 'ready' : 'pending',
        savedAt: new Date().toISOString(),
        steps: currentState.storyboard.map((shot, index) => ({
            id: `compose-step-${index + 1}`,
            order: index + 1,
            shotIndex: shot.index,
            scene: shot.scene,
            duration: shot.duration,
            transition: shot.transition || (index === currentState.storyboard.length - 1 ? '鏀跺熬鍋滅暀' : '纭垏'),
            sourceImageUrl: shot.image_url || '',
            sourceVideoUrl: shot.video_url || '',
            status: shot.video_status === 'completed' ? 'ready' : 'pending'
        })),
        output: currentState.finalVideo ? { ...currentState.finalVideo } : null
    };
}

function renderTransitionSelect(shot, context = 'storyboard') {
    const isLastShot = shot.index === currentState.storyboard.length - 1;
    if (isLastShot) {
        return `<span class="transition-tail-label">鏀跺熬鍋滅暀</span>`;
    }

    const options = TRANSITION_OPTIONS.map(option => `
        <option value="${escapeHtml(option)}" ${shot.transition === option ? 'selected' : ''}>${escapeHtml(option)}</option>
    `).join('');

    return `
        <label class="transition-select-wrap ${context}">
            <span class="transition-select-label">杞満</span>
            <select class="transition-select" data-shot-transition="${shot.index}">
                ${options}
            </select>
        </label>
    `;
}

async function waitForComposeTask(taskId) {
    const startedAt = Date.now();
    const timeoutMs = 10 * 60 * 1000;

    while (Date.now() - startedAt < timeoutMs) {
        const result = await getJson(`/api/video/compose/${taskId}`);
        const taskData = result.data;
        syncComposeChainFromTask(taskData);

        updateProgress(
            taskData.progress || 0,
            '正在合成完整视频...',
            taskData.message || '系统正在按链路拼接所有分镜视频。',
            '视频合成'
        );

        persistState();
        renderAll();

        if (taskData.status === 'completed') {
            return taskData;
        }

        if (taskData.status === 'failed') {
            throw new Error(taskData.error || '最终视频合成失败');
        }

        await sleep(1500);
    }

    throw new Error('等待最终视频合成超时');
}

function syncComposeChainFromTask(taskData) {
    const completedSteps = Number(taskData.completed_steps || 0);
    const currentStep = Math.max(Number(taskData.current_step || 0) - 1, 0);

    currentState.composeChain.status = taskData.status === 'processing'
        ? 'processing'
        : taskData.status === 'completed'
            ? 'completed'
            : currentState.composeChain.status;
    currentState.composeChain.savedAt = taskData.updated_at || new Date().toISOString();
    currentState.composeChain.taskId = taskData.id;

    currentState.composeChain.steps = currentState.composeChain.steps.map((step, index) => ({
        ...step,
        status: taskData.status === 'completed' || index < completedSteps
            ? 'completed'
            : taskData.status === 'processing' && index === currentStep
                ? 'merging'
                : 'ready'
    }));
}

function renderStoryboard() {
    if (!currentState.storyboard.length) {
        elements.storyboardSection.classList.add('hidden');
        return;
    }

    const selectedShot = getSelectedShot();
    elements.storyboardSection.classList.remove('hidden');
    elements.storyboardSummary.textContent = `当前共有 ${currentState.storyboard.length} 个镜头，已挂载 ${countCompletedImages()} 张分镜图和 ${countCompletedVideos()} 个分镜视频。`;

    const html = currentState.storyboard.map(shot => `
        <article class="shot-card ${selectedShot && shot.index === selectedShot.index ? 'active' : ''}" data-shot-index="${shot.index}">
            <div class="shot-header">
                <div>
                    <span class="shot-index">镜头 ${shot.index + 1}</span>
                    <span class="shot-duration">${shot.duration} 秒</span>
                </div>
                <div class="shot-status-group">
                    ${renderStatusPill('图片', shot.image_status)}
                    ${renderStatusPill('视频', shot.video_status)}
                </div>
            </div>
            <div class="shot-preview ${shot.image_url ? '' : 'placeholder'}">
                ${shot.image_url
                    ? `<img src="${shot.image_url}" alt="镜头 ${shot.index + 1} 分镜图">`
                    : `<div class="empty-state-icon">镜头预览</div>`
                }
            </div>
            <div class="shot-details">
                <div class="shot-detail">
                    <div class="shot-detail-label">场景描述</div>
                    <div class="shot-detail-value">${escapeHtml(shot.scene)}</div>
                </div>
                <div class="shot-detail">
                    <div class="shot-detail-label">?? Prompt</div>
                    <div class="shot-detail-value">${escapeHtml(shot.image_prompt || '???')}</div>
                </div>
                <div class="shot-detail">
                    <div class="shot-detail-label">运动 Prompt</div>
                    <div class="shot-detail-value">${escapeHtml(shot.motion_prompt || '待生成')}</div>
                </div>
                <div class="shot-detail-meta">
                    <span>镜头运动: ${escapeHtml(shot.camera_movement)}</span>
                    ${renderTransitionSelect(shot, 'storyboard')}
                </div>
            </div>
        </article>
    `).join('');

    elements.storyboardContent.innerHTML = html;
}

function renderImages() {
    if (!currentState.storyboard.length) {
        elements.imagesSection.classList.add('hidden');
        return;
    }

    const actualImageCount = countActualImages();
    const mockImageCount = countMockImages();
    const promptDirty = isPromptDirty();
    elements.imagesSection.classList.remove('hidden');
    elements.imageStats.textContent = mockImageCount > 0 && actualImageCount < currentState.storyboard.length
        ? `真实生成 ${actualImageCount}/${currentState.storyboard.length} 张，预览图 ${mockImageCount} 张`
        : `已生成 ${actualImageCount}/${currentState.storyboard.length} 张图片`;
    elements.imageSummary.textContent = actualImageCount === currentState.storyboard.length
        ? `所有分镜图已使用 ${currentState.config.model} 生成完成；如果某一张不满意，可以直接在对应卡片中重新生成。`
        : mockImageCount > 0
            ? `当前仍有 ${mockImageCount} 张本地预览图，请点击按钮使用 ${currentState.config.model} 重新生成真实图片。`
            : `分镜图会在这里集中展示，并按当前选择的 ${currentState.config.model} 模型逐张生成；如果某一张不满意，也可以单独重跑。`;

    const selectedShot = getSelectedShot();
    const html = currentState.storyboard.map(shot => `
        <article class="image-card ${selectedShot && shot.index === selectedShot.index ? 'active' : ''}" data-shot-index="${shot.index}">
            <div class="image-header">
                <span class="image-index">?? ${shot.index + 1}</span>
                <span class="image-status ${shot.image_status}">${getStatusLabel(shot.image_status)}</span>
            </div>
            <div class="image-preview ${shot.image_url ? '' : 'placeholder'}">
                ${shot.image_url
                    ? `<img src="${shot.image_url}" alt="镜头 ${shot.index + 1} 图片">`
                    : `<div class="empty-state-icon">等待图片</div>`
                }
            </div>
            <div class="media-card-copy">
                <div class="media-card-title">${escapeHtml(shot.scene)}</div>
                <div class="media-card-note">${escapeHtml(shortenText(shot.image_prompt || '分镜图生成后会在这里展示。', 72))}</div>
                <div class="media-card-meta">${renderAssetMeta(shot.image_asset, currentState.config.model)}</div>
                ${shot.image_error ? `<div class="asset-error-note">${escapeHtml(shortenText(shot.image_error, 96))}</div>` : ''}
                <div class="asset-card-actions">
                    <button
                        class="asset-action-btn"
                        type="button"
                        data-shot-action="generate-image"
                        data-shot-index="${shot.index}"
                        ${promptDirty || shot.image_status === 'generating' ? 'disabled' : ''}
                    >${getImageActionLabel(shot)}</button>
                </div>
            </div>
        </article>
    `).join('');

    elements.imagesContent.innerHTML = html;
}

function renderVideos() {
    const shouldShow = currentState.storyboard.length > 0 && (
        currentState.stageStatus.images === 'completed' ||
        currentState.stageStatus.videos !== 'pending' ||
        countCompletedVideos() > 0
    );

    if (!shouldShow) {
        elements.videosSection.classList.add('hidden');
        return;
    }

    elements.videosSection.classList.remove('hidden');
    elements.videoStats.textContent = `已生成 ${countCompletedVideos()}/${currentState.storyboard.length} 个视频`;
    elements.videoSummary.textContent = countCompletedVideos() > 0
        ? '点击任意分镜视频卡片，可以在上方预览区查看当前完成的视频；如果某一条不满意，也可以直接在卡片下重新生成。'
        : '分镜视频会按顺序逐条生成，并支持你对单条结果单独重跑。';

    renderSelectedVideoFrame();

    const selectedShot = getSelectedShot();
    const promptDirty = isPromptDirty();
    const html = currentState.storyboard.map(shot => `
        <article
            class="video-card ${selectedShot && shot.index === selectedShot.index ? 'active' : ''}"
            data-shot-index="${shot.index}"
            ${shot.video_status === 'completed' ? `data-video-url="${escapeHtml(shot.video_url || '')}" data-video-title="${escapeHtml(`?? ${shot.index + 1} ????`)}" data-video-meta="${escapeHtml(`${shot.scene} ? ${shot.duration} ? ? ${shot.camera_movement}`)}"` : ''}
        >
            <div class="video-header">
                <span class="video-index">?? ${shot.index + 1}</span>
                <span class="video-status ${shot.video_status}">${getStatusLabel(shot.video_status)}</span>
            </div>
            <div class="video-preview ${shot.video_status === 'completed' ? '' : 'placeholder'}">
                ${shot.video_status === 'completed'
                    ? `<div class="video-thumbnail">
                        <video
                            class="video-card-preview"
                            src="${escapeHtml(shot.video_url || '')}"
                            muted
                            playsinline
                            preload="metadata"
                            poster="${escapeHtml(getShotVideoPoster(shot))}"
                        ></video>
                        <div class="video-play-icon">播放</div>
                    </div>`
                    : `<div class="empty-state-icon">${shot.video_status === 'generating' ? '生成中' : '等待视频'}</div>`
                }
            </div>
            <div class="media-card-copy">
                <div class="media-card-title">${escapeHtml(shot.scene)}</div>
                <div class="media-card-note">${escapeHtml(shortenText(shot.motion_prompt || '分镜视频生成后会在这里展示运动提示。', 72))}</div>
                <div class="media-card-meta">${shot.duration} 秒 · ${escapeHtml(shot.camera_movement)}</div>
                ${shot.video_error ? `<div class="asset-error-note">${escapeHtml(shortenText(shot.video_error, 96))}</div>` : ''}
                <div class="asset-card-actions">
                    <button
                        class="asset-action-btn"
                        type="button"
                        data-shot-action="generate-video"
                        data-shot-index="${shot.index}"
                        ${promptDirty || shot.video_status === 'generating' || !isActualImageReady(shot) ? 'disabled' : ''}
                    >${getVideoActionLabel(shot)}</button>
                </div>
            </div>
        </article>
    `).join('');

    elements.videosContent.innerHTML = html;
}

function renderSelectedVideoFrame() {
    const selectedShot = getSelectedShot();

    if (!selectedShot || selectedShot.video_status !== 'completed') {
        elements.selectedVideoBadge.textContent = '待选择';
        elements.selectedVideoMeta.textContent = '请选择一个已完成的分镜视频';
        elements.selectedVideoFrame.innerHTML = renderEmptyFrame(
            '还没有可预览的分镜视频',
            '分镜视频生成完成后，这里会突出显示当前选中的完成视频。'
        );
        return;
    }

    elements.selectedVideoBadge.textContent = `镜头 ${selectedShot.index + 1}`;
    elements.selectedVideoMeta.textContent = `${selectedShot.duration} 秒 · ${selectedShot.camera_movement} · ${formatTime(selectedShot.video_asset?.generated_at)}`;
    elements.selectedVideoFrame.innerHTML = renderMediaFrame({
        title: `镜头 ${selectedShot.index + 1} 完成视频`,
        subtitle: selectedShot.scene,
        description: selectedShot.motion_prompt,
        imageUrl: getShotVideoPoster(selectedShot),
        videoUrl: selectedShot.video_url,
        previewTitle: `镜头 ${selectedShot.index + 1} 完成视频`,
        previewMeta: `${selectedShot.scene} · ${selectedShot.duration} 秒 · ${selectedShot.camera_movement}`,
        status: 'completed',
        meta: [
            `${selectedShot.duration} 秒`,
            selectedShot.camera_movement,
            `视频地址 ${selectedShot.video_url}`
        ]
    });
}

function renderComposeChain() {
    const shouldShow = currentState.composeChain.steps.length > 0 || currentState.finalVideo;

    if (!shouldShow) {
        elements.composeChainSection.classList.add('hidden');
        return;
    }

    elements.composeChainSection.classList.remove('hidden');

    const chainStatus = currentState.composeChain.status || 'pending';
    const totalShots = currentState.storyboard.length;
    const completedVideos = countCompletedVideos();

    if (chainStatus === 'completed') {
        elements.composeSummary.textContent = '所有分镜视频已经完成合成，链路结果和最终成片都已保存。';
    } else if (chainStatus === 'processing') {
        elements.composeSummary.textContent = '系统正在按照合成链路依次拼接每个分镜视频。';
    } else {
        elements.composeSummary.textContent = `${completedVideos}/${totalShots} 个分镜视频已经进入合成链路，链路状态会持续保存在本地。`;
    }

    elements.composeStatus.textContent = getComposeStatusText(chainStatus);

    const stepHtml = currentState.composeChain.steps.map((step, index) => `
        <div class="compose-chain-item">
            <div class="chain-step ${step.status}" data-shot-index="${step.shotIndex}">
                <span class="chain-order">${String(step.order).padStart(2, '0')}</span>
                <span class="chain-title">?? ${step.order}</span>
                <span class="chain-copy">${escapeHtml(shortenText(step.scene, 28))}</span>
                <span class="chain-meta">${step.duration} ?</span>
                <span class="chain-transition-slot">${renderTransitionSelect({ index: step.shotIndex, transition: step.transition }, 'compose')}</span>
                <span class="chain-status">${getChainStatusText(step.status)}</span>
            </div>
            ${index < currentState.composeChain.steps.length - 1
                ? `<div class="chain-connector"><span>${escapeHtml(step.transition)}</span></div>`
                : ''
            }
        </div>
    `).join('');

    const outputStatus = currentState.finalVideo
        ? 'completed'
        : currentState.stageStatus.compose === 'processing'
            ? 'processing'
            : 'pending';

    elements.composeChainContent.innerHTML = `
        <div class="compose-chain-track">
            ${stepHtml}
            <div class="chain-output ${outputStatus}">
                <span class="chain-output-label">最终成片</span>
                <strong>${currentState.finalVideo ? '已完成合成' : '等待输出'}</strong>
                <span>${currentState.finalVideo ? `${currentState.finalVideo.duration} 秒 · ${currentState.finalVideo.shots} 个镜头` : '所有分镜视频准备完成后进入合成'}</span>
            </div>
        </div>
    `;
}

function renderDeliveryCenter() {
    const completedShots = getCompletedShots();
    const shouldShow = completedShots.length > 0 || Boolean(currentState.finalVideo);

    if (!shouldShow) {
        elements.finalVideoSection.classList.add('hidden');
        return;
    }

    elements.finalVideoSection.classList.remove('hidden');
    elements.deliverySummary.textContent = currentState.finalVideo
        ? `已完成 ${completedShots.length}/${currentState.storyboard.length} 个分镜视频，并且已经输出最终合成成片。`
        : `已完成 ${completedShots.length}/${currentState.storyboard.length} 个分镜视频，最终成片区域已准备好承接合成结果。`;

    renderCompletedVideosPanel(completedShots);
    renderFinalVideoPanel();
}

function renderCompletedVideosPanel(completedShots) {
    const focusedShot = getFocusedCompletedShot(completedShots);

    elements.completedVideosMeta.textContent = completedShots.length
        ? `已完成 ${completedShots.length}/${currentState.storyboard.length} 个分镜视频`
        : '尚未生成分镜视频';

    elements.completedVideosFrame.innerHTML = focusedShot
        ? renderMediaFrame({
            title: `镜头 ${focusedShot.index + 1} 已完成视频`,
            subtitle: focusedShot.scene,
            description: focusedShot.motion_prompt,
            imageUrl: getShotVideoPoster(focusedShot),
            videoUrl: focusedShot.video_url,
            previewTitle: `镜头 ${focusedShot.index + 1} 已完成视频`,
            previewMeta: `${focusedShot.scene} · ${focusedShot.duration} 秒 · ${focusedShot.camera_movement}`,
            status: 'completed',
            meta: [
                `${focusedShot.duration} 秒`,
                focusedShot.camera_movement,
                formatTime(focusedShot.video_asset?.generated_at)
            ]
        })
        : renderEmptyFrame(
            '等待分镜视频完成',
            '视频生成完成后，这里会集中展示已完成的视频成果。'
        );

    elements.completedVideosList.innerHTML = completedShots.map(shot => `
        <button class="completed-video-pill ${shot.index === currentState.selectedShotIndex ? 'active' : ''}" data-shot-index="${shot.index}">
            镜头 ${shot.index + 1}
        </button>
    `).join('');
}

function renderFinalVideoPanel() {
    if (!currentState.finalVideo) {
        elements.finalVideoMeta.textContent = '尚未进入合成阶段';
        elements.finalCompositionFrame.innerHTML = renderEmptyFrame(
            '等待最终合成',
            '点击“合成完整视频”后，这里会显示最终成片的完整信息。'
        );
        return;
    }

    elements.finalVideoMeta.textContent = `${currentState.finalVideo.duration} 秒 · ${currentState.finalVideo.shots} 个镜头 · ${formatTime(currentState.finalVideo.completed_at)}`;
    elements.finalCompositionFrame.innerHTML = renderMediaFrame({
        title: currentState.finalVideo.title,
        subtitle: '最终合成完成视频',
        description: '完整视频已经输出，可继续下载、分享，或导出包含合成链路的 JSON 文件。',
        imageUrl: currentState.finalVideo.poster,
        videoUrl: currentState.finalVideo.url,
        previewTitle: currentState.finalVideo.title,
        previewMeta: `${currentState.finalVideo.duration} 秒 · ${currentState.finalVideo.shots} 个镜头`,
        status: 'completed',
        meta: [
            `${currentState.finalVideo.duration} 秒`,
            `${currentState.finalVideo.shots} 个镜头`,
            '合成链路已保存'
        ]
    });
}

function renderStatusPill(prefix, status) {
    return `<span class="status-pill ${status}">${escapeHtml(prefix)} ${getShortStatusLabel(status)}</span>`;
}

function renderAssetMeta(asset, fallbackModel) {
    if (!asset) {
        return `待生成 · ${escapeHtml(fallbackModel || '未指定模型')}`;
    }

    if (asset.provider === 'mock') {
        return `Mock 预览 · ${formatTime(asset.generated_at)}`;
    }

    return `${escapeHtml(asset.model || fallbackModel || '未指定模型')} · ${formatTime(asset.generated_at)}`;
}

function getImageActionLabel(shot) {
    if (isPromptDirty()) {
        return '请先重新生成分镜脚本';
    }

    if (shot.image_status === 'generating') {
        return '生成中...';
    }

    if (shot.image_status === 'completed') {
        return '??????';
    }

    if (shot.image_status === 'error') {
        return '??????';
    }

    return '????';
}

function getVideoActionLabel(shot) {
    if (isPromptDirty()) {
        return '??????????';
    }

    if (!isActualImageReady(shot)) {
        return '??????';
    }

    if (shot.video_status === 'generating') {
        return '???...';
    }

    if (shot.video_status === 'completed') {
        return '??????';
    }

    if (shot.video_status === 'error') {
        return '??????';
    }

    return '????';
}

function getShotVideoPoster(shot) {
    return shot.video_asset?.poster || shot.image_url || createShotArtwork(shot, 'video');
}

function buildShotVideoPrompt(shot) {
    const originalContext = currentState.prompt ? `${currentState.prompt}, ` : '';
    return `${originalContext}${shot.motion_prompt || ''}`.trim().replace(/^,|,$/g, '');
}

function resolveVideoModel(videoModel) {
    if (!videoModel || videoModel === 'mock') {
        return 'wan2.6-i2v';
    }

    if (videoModel === 'wan2.6-i2v') {
        return videoModel;
    }

    return 'wan2.6-i2v';
}

function createFinalVideoPosterFromStoryboard() {
    const completedShots = currentState.storyboard.filter(shot => shot.image_url);

    if (!completedShots.length) {
        return createFinalArtwork();
    }

    if (completedShots.length === 1) {
        return completedShots[0].image_url;
    }

    const frameCount = Math.min(completedShots.length, 4);
    const frames = completedShots.slice(0, frameCount);
    const canvasWidth = 1280;
    const canvasHeight = 720;
    const gap = 28;
    const cols = frameCount === 2 ? 2 : 2;
    const rows = frameCount <= 2 ? 1 : 2;
    const cardWidth = Math.floor((canvasWidth - gap * (cols + 1)) / cols);
    const cardHeight = Math.floor((canvasHeight - gap * (rows + 1)) / rows);

    const cards = frames.map((shot, index) => {
        const row = rows === 1 ? 0 : Math.floor(index / 2);
        const col = rows === 1 ? index : index % 2;
        const x = gap + col * (cardWidth + gap);
        const y = gap + row * (cardHeight + gap);
        return `
            <g>
                <rect x="${x}" y="${y}" width="${cardWidth}" height="${cardHeight}" rx="26" fill="#0b1520" opacity="0.92" />
                <image href="${escapeSvgAttribute(shot.image_url)}" x="${x}" y="${y}" width="${cardWidth}" height="${cardHeight}" preserveAspectRatio="xMidYMid slice" />
                <rect x="${x}" y="${y}" width="${cardWidth}" height="${cardHeight}" rx="26" fill="none" stroke="rgba(255,255,255,0.18)" />
                <rect x="${x + 18}" y="${y + 18}" width="94" height="38" rx="19" fill="rgba(6,14,24,0.72)" />
                <text x="${x + 65}" y="${y + 44}" text-anchor="middle" fill="#f5f7fb" font-size="24" font-family="Arial, Helvetica, sans-serif" font-weight="700">Shot ${shot.index + 1}</text>
            </g>
        `;
    }).join('');

    const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="${canvasWidth}" height="${canvasHeight}" viewBox="0 0 ${canvasWidth} ${canvasHeight}">
            <defs>
                <linearGradient id="finalCompositeBg" x1="0" x2="1" y1="0" y2="1">
                    <stop offset="0%" stop-color="#09131f" />
                    <stop offset="100%" stop-color="#122337" />
                </linearGradient>
            </defs>
            <rect width="${canvasWidth}" height="${canvasHeight}" fill="url(#finalCompositeBg)" />
            ${cards}
            <rect x="28" y="${canvasHeight - 108}" width="${canvasWidth - 56}" height="72" rx="24" fill="rgba(6,14,24,0.62)" />
            <text x="64" y="${canvasHeight - 62}" fill="#f7fbff" font-size="34" font-family="Arial, Helvetica, sans-serif" font-weight="700">Final Composite Preview</text>
            <text x="${canvasWidth - 64}" y="${canvasHeight - 62}" text-anchor="end" fill="#d8e4f2" font-size="26" font-family="Arial, Helvetica, sans-serif">${currentState.storyboard.length} shots 路 ${currentState.storyboard.reduce((sum, shot) => sum + shot.duration, 0)}s</text>
        </svg>
    `;

    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function renderEmptyFrame(title, description) {
    return `
        <div class="frame-empty">
            <div class="frame-empty-icon">??</div>
            <div class="frame-empty-title">${escapeHtml(title)}</div>
            <div class="frame-empty-copy">${escapeHtml(description)}</div>
        </div>
    `;
}

function renderMediaFrame({ title, subtitle, description, imageUrl, videoUrl, previewTitle, previewMeta, status, meta }) {
    const visualContent = videoUrl
        ? `
            <video class="media-frame-video" src="${escapeHtml(videoUrl)}" controls playsinline preload="metadata" poster="${escapeHtml(imageUrl || '')}"></video>
            <div class="media-frame-video-badge">????</div>
            <button
                class="media-frame-expand"
                type="button"
                data-video-url="${escapeHtml(videoUrl)}"
                data-video-title="${escapeHtml(previewTitle || title)}"
                data-video-meta="${escapeHtml(previewMeta || subtitle || '')}"
            >????</button>
        `
        : `<img src="${imageUrl}" alt="${escapeHtml(title)}">`;

    return `
        <div class="media-frame ${status}">
            <div class="media-frame-visual">
                ${visualContent}
                <div class="media-frame-overlay">
                    <span class="media-chip ${status}">${getStatusLabel(status)}</span>
                </div>
            </div>
            <div class="media-frame-body">
                <div class="media-frame-title">${escapeHtml(title)}</div>
                <div class="media-frame-subtitle">${escapeHtml(subtitle)}</div>
                <div class="media-frame-copy">${escapeHtml(description || '')}</div>
                <div class="media-frame-meta">
                    ${(meta || []).map(item => `<span>${escapeHtml(item)}</span>`).join('')}
                </div>
            </div>
        </div>
    `;
}

function refreshActionButtons() {
    const hasStoryboard = currentState.storyboard.length > 0;
    const promptDirty = isPromptDirty();
    const allImagesReady = hasStoryboard && countActualImages() === currentState.storyboard.length;
    const allVideosReady = hasStoryboard && countCompletedVideos() === currentState.storyboard.length;
    const imageQueueCount = hasStoryboard ? countBatchImageCandidates() : 0;
    const videoQueueCount = hasStoryboard ? countBatchVideoCandidates() : 0;
    const isStoryboardProcessing = currentState.stageStatus.storyboard === 'processing';
    const isImagesProcessing = currentState.stageStatus.images === 'processing';
    const isVideosProcessing = currentState.stageStatus.videos === 'processing';
    const isComposeProcessing = currentState.stageStatus.compose === 'processing';

    elements.generateStoryboardBtn.disabled = isStoryboardProcessing;
    elements.generateStoryboardBtn.textContent = isStoryboardProcessing
        ? '正在生成分镜脚本...'
        : promptDirty
            ? '按当前输入重新生成分镜脚本'
            : hasStoryboard
                ? '重新生成分镜脚本'
                : '生成分镜脚本';

    elements.generateImagesBtn.classList.toggle('hidden', !hasStoryboard);
    elements.generateImagesBtn.disabled = !hasStoryboard || isImagesProcessing || promptDirty || imageQueueCount === 0;
    elements.generateImagesBtn.textContent = promptDirty
        ? '请先重新生成分镜脚本'
        : isImagesProcessing
            ? '正在逐张生成分镜图片...'
            : imageQueueCount === 0
            ? '分镜图片已生成'
            : countCompletedImages() > 0
                ? `继续生成剩余 ${imageQueueCount} 张图片`
                : '逐张生成分镜图片';

    elements.generateVideosBtn.classList.toggle('hidden', !hasStoryboard);
    elements.generateVideosBtn.disabled = !allImagesReady || isVideosProcessing || promptDirty || videoQueueCount === 0;
    elements.generateVideosBtn.textContent = promptDirty
        ? '请先重新生成分镜脚本'
        : isVideosProcessing
            ? '正在逐条生成分镜视频...'
            : videoQueueCount === 0
                ? '分镜视频已生成'
                : countCompletedVideos() > 0
                    ? `继续生成剩余 ${videoQueueCount} 条视频`
                : '生成分镜视频';

    elements.composeVideoBtn.classList.toggle('hidden', !allVideosReady && !currentState.finalVideo);
    elements.composeVideoBtn.disabled = !allVideosReady || isComposeProcessing || Boolean(currentState.finalVideo) || promptDirty;
    elements.composeVideoBtn.textContent = promptDirty
        ? '请先重新生成分镜脚本'
        : currentState.finalVideo
        ? '完整视频已合成'
        : isComposeProcessing
            ? '正在合成完整视频...'
            : '合成完整视频';

    elements.downloadBtn.disabled = !currentState.finalVideo;
    elements.shareBtn.disabled = !currentState.finalVideo;
}

function updateStorageBadge() {
    if (!elements.storageBadge) {
        return;
    }

    const savedAt = currentState.composeChain.savedAt || currentState.lastSavedAt;
    elements.storageBadge.textContent = savedAt
        ? `链路已保存 ${formatTime(savedAt)}`
        : '链路未保存';
}

function handleShotSelection(event) {
    if (event.target.closest('.asset-action-btn')) {
        return;
    }

    const shotElement = event.target.closest('[data-shot-index]');
    if (!shotElement) {
        return;
    }

    const shotIndex = Number(shotElement.dataset.shotIndex);
    if (!Number.isInteger(shotIndex)) {
        return;
    }

    currentState.selectedShotIndex = shotIndex;
    persistState();
    renderStoryboard();
    renderImages();
    renderVideos();
    renderDeliveryCenter();
}

async function handleShotAssetAction(event) {
    const button = event.target.closest('.asset-action-btn');
    if (!button) {
        return;
    }

    event.preventDefault();
    event.stopPropagation();

    const shotIndex = Number(button.dataset.shotIndex);
    const action = button.dataset.shotAction;
    if (!Number.isInteger(shotIndex) || !action || button.disabled) {
        return;
    }

    if (action === 'generate-image') {
        await runSingleShotGeneration({
            shotIndex,
            mediaType: 'image',
            progressTitle: '正在处理单张分镜图片...',
            progressDetail: `镜头 ${shotIndex + 1} 将被单独重新生成；完成后你可以继续决定是否重跑对应视频。`,
            stageTag: '分镜图片',
            generateShot: () => generateImageForShot(shotIndex, {
                showProgress: true,
                queueDetail: `镜头 ${shotIndex + 1} 正在单独生成图片。`
            })
        });
        return;
    }

    if (action === 'generate-video') {
        await runSingleShotGeneration({
            shotIndex,
            mediaType: 'video',
            progressTitle: '正在处理单条分镜视频...',
            progressDetail: `镜头 ${shotIndex + 1} 将被单独重新生成视频，最终成片会自动改为待重新合成。`,
            stageTag: '分镜视频',
            generateShot: () => generateVideoForShot(shotIndex, {
                showProgress: true,
                queueDetail: `镜头 ${shotIndex + 1} 正在单独生成视频。`
            })
        });
    }
}

function handleVideoCardHoverStart(event) {
    const card = event.target.closest('.video-card[data-video-url]');
    if (!card || card.contains(event.relatedTarget)) {
        return;
    }

    const video = card.querySelector('.video-card-preview');
    if (!video) {
        return;
    }

    video.currentTime = 0;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
    }
}

function handleVideoCardHoverEnd(event) {
    const card = event.target.closest('.video-card[data-video-url]');
    if (!card || card.contains(event.relatedTarget)) {
        return;
    }

    const video = card.querySelector('.video-card-preview');
    if (!video) {
        return;
    }

    video.pause();
    try {
        video.currentTime = 0;
    } catch (error) {
        console.debug('?? hover ??????:', error);
    }
}

function handleVideoPreviewClick(event) {
    if (event.target.closest('.asset-action-btn')) {
        return;
    }

    const trigger = event.target.closest('[data-video-url]');
    if (!trigger) {
        return;
    }

    const videoUrl = trigger.dataset.videoUrl;
    if (!videoUrl) {
        return;
    }

    openVideoPreviewModal({
        url: videoUrl,
        title: trigger.dataset.videoTitle || '视频预览',
        meta: trigger.dataset.videoMeta || ''
    });
}

function openVideoPreviewModal({ url, title, meta }) {
    elements.videoPreviewTitle.textContent = title || '视频预览';
    elements.videoPreviewMeta.textContent = meta || '正在播放所选视频';
    elements.videoPreviewPlayer.src = url;
    elements.videoPreviewModal.classList.remove('hidden');
    document.body.classList.add('modal-open');

    const playPromise = elements.videoPreviewPlayer.play();
    if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
    }
}

function closeVideoPreviewModal() {
    elements.videoPreviewPlayer.pause();
    elements.videoPreviewPlayer.removeAttribute('src');
    elements.videoPreviewPlayer.load();
    elements.videoPreviewModal.classList.add('hidden');
    document.body.classList.remove('modal-open');
}

function handleVideoPreviewKeydown(event) {
    if (event.key === 'Escape' && !elements.videoPreviewModal.classList.contains('hidden')) {
        closeVideoPreviewModal();
    }
}

function handlePromptInputChange() {
    refreshActionButtons();
}

function handleTransitionChange(event) {
    const select = event.target.closest('[data-shot-transition]');
    if (!select) {
        return;
    }

    const shotIndex = Number(select.dataset.shotTransition);
    if (!Number.isInteger(shotIndex)) {
        return;
    }

    const shot = getShotByIndex(shotIndex);
    if (!shot) {
        return;
    }

    const isLastShot = shot.index === currentState.storyboard.length - 1;
    shot.transition = isLastShot ? '????' : (TRANSITION_OPTIONS.includes(select.value) ? select.value : '??');
    resetFinalCompositionState();
    currentState.composeChain = buildComposeChainFromStoryboard();
    persistState();
    renderAll();
}

function handleDownload() {
    if (!currentState.finalVideo) {
        alert('最终成片尚未生成');
        return;
    }

    const anchor = document.createElement('a');
    anchor.href = currentState.finalVideo.url;
    anchor.download = `final_video_${Date.now()}.mp4`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
}

function handleShare() {
    if (!currentState.finalVideo) {
        alert('最终成片尚未生成');
        return;
    }

    const shareUrl = currentState.finalVideo.share_url || `${window.location.href.split('#')[0]}#final-video`;
    navigator.clipboard.writeText(shareUrl).then(() => {
        alert(`分享链接已复制\n\n${shareUrl}`);
    }).catch(() => {
        alert(`分享链接：\n\n${shareUrl}`);
    });
}

function handleRestart() {
    if (!confirm('确定要重新开始吗？当前分镜图、分镜视频和合成链路都会被清空。')) {
        return;
    }

    localStorage.removeItem(STORAGE_KEY);
    location.reload();
}

function handleExport() {
    if (!currentState.storyboard.length) {
        alert('还没有可导出的分镜数据');
        return;
    }

    const exportData = {
        prompt: currentState.prompt,
        config: currentState.config,
        stage_status: currentState.stageStatus,
        storyboard: currentState.storyboard,
        compose_chain: currentState.composeChain,
        final_video: currentState.finalVideo,
        total_shots: currentState.storyboard.length,
        total_duration: currentState.storyboard.reduce((sum, shot) => sum + shot.duration, 0),
        exported_at: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `video_pipeline_${Date.now()}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
}

function showProgress(text, percent, detail, stageTag) {
    elements.progressSection.classList.remove('hidden');
    updateProgress(percent, text, detail, stageTag);
}

function updateProgress(percent, text, detail, stageTag) {
    elements.progressFill.style.width = `${percent}%`;
    elements.progressPercent.textContent = `${percent}%`;

    if (text) {
        elements.progressText.textContent = text;
    }

    if (detail) {
        elements.progressDetail.textContent = detail;
    }

    if (stageTag) {
        elements.progressStageTag.textContent = stageTag;
    }
}

function hideProgress() {
    setTimeout(() => {
        elements.progressSection.classList.add('hidden');
    }, 400);
}

async function postJson(url, payload) {
    const response = await fetch(`${API_BASE}${url}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
    });

    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(result.error || `请求失败 (${response.status})`);
    }

    return result;
}

async function getJson(url) {
    const response = await fetch(`${API_BASE}${url}`);
    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(result.error || `请求失败 (${response.status})`);
    }

    return result;
}

function getStatusLabel(status) {
    const map = {
        pending: '待生成',
        generating: '生成中',
        processing: '处理中',
        completed: '已完成',
        ready: '待合成',
        error: '失败'
    };

    return map[status] || status;
}

function getShortStatusLabel(status) {
    const map = {
        pending: '待生成',
        generating: '生成中',
        completed: '已完成',
        error: '失败'
    };

    return map[status] || status;
}

function getComposeStatusText(status) {
    const map = {
        pending: '待合成',
        ready: '链路已保存',
        processing: '合成中',
        completed: '合成完成'
    };

    return map[status] || status;
}

function getChainStatusText(status) {
    const map = {
        pending: '待加入',
        ready: '待合成',
        merging: '合成中',
        completed: '已合成'
    };

    return map[status] || status;
}

function getFocusedCompletedShot(completedShots) {
    if (!completedShots.length) {
        return null;
    }

    const selectedShot = getSelectedShot();
    if (selectedShot && selectedShot.video_status === 'completed') {
        return selectedShot;
    }

    return completedShots[0];
}

function createFallbackImagePrompt(shot, style) {
    return `${style} style, cinematic frame, ${shot.scene}, detailed lighting, highly visual storytelling`;
}

function createFallbackMotionPrompt(cameraMovement) {
    const map = {
        dive_down: 'camera diving down smoothly with cinematic motion',
        zoom_in: 'camera pushing in slowly toward the main subject',
        zoom_out: 'camera pulling back to reveal more environment',
        rotate: 'camera rotating around the subject with smooth orbit',
        pan: 'camera panning gently across the scene',
        static: 'camera locked off with subtle environmental movement'
    };

    return map[cameraMovement] || map.static;
}

function createShotArtwork(shot, variant) {
    const theme = buildArtworkTheme(shot, variant);
    const atmosphere = buildArtworkAtmosphere(theme);
    const sceneShapes = buildArtworkSceneShapes(shot, theme, variant);
    const motionShapes = buildArtworkMotionShapes(shot, theme, variant);
    const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
            <defs>
                <linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">
                    <stop offset="0%" stop-color="${theme.top}" />
                    <stop offset="52%" stop-color="${theme.mid}" />
                    <stop offset="100%" stop-color="${theme.bottom}" />
                </linearGradient>
                <linearGradient id="glow" x1="0" x2="1" y1="0.2" y2="1">
                    <stop offset="0%" stop-color="${theme.glow}" stop-opacity="0.9" />
                    <stop offset="100%" stop-color="${theme.glowSoft}" stop-opacity="0.08" />
                </linearGradient>
                <linearGradient id="lineGlow" x1="0" x2="1" y1="0" y2="0">
                    <stop offset="0%" stop-color="${theme.highlight}" stop-opacity="0" />
                    <stop offset="50%" stop-color="${theme.highlight}" stop-opacity="0.9" />
                    <stop offset="100%" stop-color="${theme.highlight}" stop-opacity="0" />
                </linearGradient>
            </defs>
            <rect width="1280" height="720" fill="${theme.frame}" />
            <rect x="24" y="24" width="1232" height="672" rx="42" fill="url(#bg)" />
            <rect x="24" y="24" width="1232" height="672" rx="42" fill="url(#glow)" opacity="0.28" />
            ${atmosphere}
            ${sceneShapes}
            ${motionShapes}
            <rect x="24" y="24" width="1232" height="672" rx="42" fill="none" stroke="${theme.border}" stroke-opacity="0.65" />
        </svg>
    `;

    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function buildArtworkTheme(shot, variant) {
    const text = `${shot.scene || ''} ${shot.image_prompt || ''}`.toLowerCase();
    const themes = {
        cyberpunk: {
            top: '#1d2850',
            mid: '#3454d1',
            bottom: '#0f172f',
            glow: '#7ee7ff',
            glowSoft: '#ff6ca8',
            highlight: '#a6f5ff',
            border: '#87deff',
            frame: '#08111e',
            motif: 'city'
        },
        battle: {
            top: '#31131e',
            mid: '#8f2031',
            bottom: '#1f1018',
            glow: '#ff8d5c',
            glowSoft: '#ffd07a',
            highlight: '#ffd8a6',
            border: '#ffb27a',
            frame: '#130c12',
            motif: 'battle'
        },
        nature: {
            top: '#173d35',
            mid: '#3b8d7b',
            bottom: '#132b25',
            glow: '#9be0bd',
            glowSoft: '#f1f7b8',
            highlight: '#ecffe5',
            border: '#8fe6c2',
            frame: '#081813',
            motif: 'mountains'
        },
        ocean: {
            top: '#082a4d',
            mid: '#1496bb',
            bottom: '#041d32',
            glow: '#88f0ff',
            glowSoft: '#9dc8ff',
            highlight: '#d7f9ff',
            border: '#85def0',
            frame: '#04111c',
            motif: 'waves'
        },
        ink: {
            top: '#efe6d2',
            mid: '#cbc1ad',
            bottom: '#9d9382',
            glow: '#ffffff',
            glowSoft: '#f4ede1',
            highlight: '#ffffff',
            border: '#9b8e79',
            frame: '#e2d7c6',
            motif: 'ink'
        },
        portrait: {
            top: '#311a47',
            mid: '#6d46a2',
            bottom: '#1b1325',
            glow: '#ffd0f0',
            glowSoft: '#f1ae7a',
            highlight: '#fff0ff',
            border: '#d7b1ff',
            frame: '#120d18',
            motif: 'portrait'
        },
        default: {
            top: '#13355d',
            mid: '#5ea9ff',
            bottom: '#2436c7',
            glow: '#dff6ff',
            glowSoft: '#9cbaff',
            highlight: '#ffffff',
            border: '#9ecfff',
            frame: '#08111e',
            motif: 'abstract'
        }
    };

    if (text.includes('赛博') || text.includes('cyberpunk') || text.includes('霓虹') || text.includes('未来')) {
        return themes.cyberpunk;
    }
    if (text.includes('搏斗') || text.includes('战斗') || text.includes('fight') || text.includes('冲突')) {
        return themes.battle;
    }
    if (text.includes('海') || text.includes('海洋') || text.includes('ocean') || text.includes('water')) {
        return themes.ocean;
    }
    if (text.includes('山') || text.includes('森林') || text.includes('日出') || text.includes('草') || text.includes('自然')) {
        return themes.nature;
    }
    if (text.includes('??') || text.includes('ink')) {
        return themes.ink;
    }
    if (text.includes('人物') || text.includes('人像') || text.includes('角色') || text.includes('portrait')) {
        return themes.portrait;
    }

    return variant === 'video'
        ? {
            ...themes.default,
            top: '#2e1833',
            mid: '#ff7a59',
            bottom: '#3b225a',
            glow: '#ffd3a1',
            glowSoft: '#ff8f70',
            border: '#ffc18c',
            motif: 'battle'
        }
        : themes.default;
}

function buildArtworkAtmosphere(theme) {
    return `
        <circle cx="1080" cy="154" r="150" fill="${theme.glow}" fill-opacity="0.14" />
        <circle cx="170" cy="590" r="170" fill="${theme.glowSoft}" fill-opacity="0.16" />
        <circle cx="680" cy="120" r="76" fill="${theme.highlight}" fill-opacity="0.06" />
        <path d="M0 560 C280 470, 520 650, 820 560 S1280 530, 1280 620 L1280 720 L0 720 Z" fill="#03070d" fill-opacity="0.26" />
    `;
}

function buildArtworkSceneShapes(shot, theme, variant) {
    const motif = theme.motif;

    if (motif === 'city') {
        return `
            <rect x="140" y="340" width="110" height="220" rx="8" fill="#0b1320" fill-opacity="0.58" />
            <rect x="250" y="260" width="84" height="300" rx="8" fill="#111a2b" fill-opacity="0.7" />
            <rect x="344" y="300" width="126" height="260" rx="8" fill="#0c1422" fill-opacity="0.62" />
            <rect x="470" y="220" width="104" height="340" rx="8" fill="#0d1728" fill-opacity="0.76" />
            <rect x="602" y="292" width="82" height="268" rx="8" fill="#0b1320" fill-opacity="0.7" />
            <rect x="712" y="196" width="136" height="364" rx="8" fill="#111b2d" fill-opacity="0.78" />
            <rect x="862" y="260" width="112" height="300" rx="8" fill="#0d1627" fill-opacity="0.68" />
            <rect x="996" y="330" width="92" height="230" rx="8" fill="#0c1422" fill-opacity="0.58" />
            <rect x="210" y="405" width="940" height="4" fill="url(#lineGlow)" />
            <rect x="260" y="462" width="820" height="3" fill="url(#lineGlow)" opacity="0.74" />
        `;
    }

    if (motif === 'battle') {
        return `
            <path d="M180 560 C280 420, 420 370, 520 330 C570 308, 618 310, 650 350 C700 418, 636 540, 540 584 C420 640, 280 640, 180 560 Z" fill="#0c1118" fill-opacity="0.52" />
            <path d="M1100 560 C1000 420, 860 370, 760 330 C710 308, 662 310, 630 350 C580 418, 644 540, 740 584 C860 640, 1000 640, 1100 560 Z" fill="#0c1118" fill-opacity="0.5" />
            <path d="M250 240 C420 310, 520 360, 660 370" stroke="${theme.highlight}" stroke-width="8" stroke-opacity="0.28" fill="none" />
            <path d="M1030 210 C900 300, 790 350, 640 382" stroke="${theme.glow}" stroke-width="10" stroke-opacity="0.28" fill="none" />
        `;
    }

    if (motif === 'waves') {
        return `
            <circle cx="980" cy="168" r="104" fill="${theme.highlight}" fill-opacity="0.15" />
            <path d="M0 470 C120 450, 220 520, 360 500 S600 430, 760 480 S1040 560, 1280 500 L1280 720 L0 720 Z" fill="#06253f" fill-opacity="0.46" />
            <path d="M0 520 C120 500, 220 570, 360 550 S600 480, 760 530 S1040 610, 1280 550" stroke="${theme.highlight}" stroke-opacity="0.24" stroke-width="8" fill="none" />
            <path d="M0 572 C140 550, 280 626, 420 596 S700 526, 860 576 S1100 646, 1280 608" stroke="${theme.glow}" stroke-opacity="0.22" stroke-width="6" fill="none" />
        `;
    }

    if (motif === 'mountains') {
        return `
            <circle cx="990" cy="160" r="96" fill="${theme.highlight}" fill-opacity="0.2" />
            <path d="M0 530 L170 340 L340 560 L500 290 L700 580 L860 360 L1090 610 L1280 390 L1280 720 L0 720 Z" fill="#0c1c18" fill-opacity="0.52" />
            <path d="M0 600 L120 490 L260 620 L430 440 L590 650 L760 500 L940 670 L1140 520 L1280 650 L1280 720 L0 720 Z" fill="#081511" fill-opacity="0.46" />
        `;
    }

    if (motif === 'ink') {
        return `
            <circle cx="1000" cy="164" r="90" fill="#f5ecdb" fill-opacity="0.32" />
            <path d="M120 480 C240 400, 400 350, 560 390 C680 420, 820 500, 980 486 C1070 478, 1140 440, 1210 390 L1210 720 L120 720 Z" fill="#322c25" fill-opacity="0.32" />
            <path d="M160 250 C330 210, 480 250, 610 220 C780 180, 920 120, 1120 170" stroke="#1c1814" stroke-width="18" stroke-linecap="round" stroke-opacity="0.22" fill="none" />
            <path d="M180 300 C420 330, 620 280, 840 320" stroke="#231e19" stroke-width="8" stroke-linecap="round" stroke-opacity="0.2" fill="none" />
        `;
    }

    if (motif === 'portrait') {
        return `
            <circle cx="650" cy="260" r="116" fill="#0f1520" fill-opacity="0.5" />
            <path d="M470 580 C480 450, 540 380, 650 380 C760 380, 820 450, 830 580 Z" fill="#0c1118" fill-opacity="0.54" />
            <path d="M520 220 C560 168, 618 144, 682 150 C742 156, 792 196, 820 260" stroke="${theme.highlight}" stroke-width="12" stroke-linecap="round" stroke-opacity="0.16" fill="none" />
        `;
    }

    return `
        <path d="M120 500 C250 360, 380 420, 490 360 C610 294, 770 180, 930 250 C1060 308, 1120 450, 1180 510 L1180 720 L120 720 Z" fill="#08111c" fill-opacity="0.38" />
        <path d="M120 250 C280 190, 470 290, 620 230 C780 170, 960 130, 1130 220" stroke="${theme.highlight}" stroke-width="10" stroke-opacity="0.14" fill="none" />
    `;
}

function buildArtworkMotionShapes(shot, theme, variant) {
    const movement = shot.camera_movement || 'static';

    if (movement === 'dive_down') {
        return `
            <path d="M640 60 L700 260 L640 220 L580 260 Z" fill="${theme.highlight}" fill-opacity="0.32" />
            <path d="M640 120 L640 610" stroke="${theme.highlight}" stroke-width="6" stroke-opacity="0.22" stroke-dasharray="20 20" />
        `;
    }

    if (movement === 'zoom_in') {
        return `
            <circle cx="640" cy="360" r="170" fill="none" stroke="${theme.highlight}" stroke-width="5" stroke-opacity="0.2" />
            <circle cx="640" cy="360" r="110" fill="none" stroke="${theme.highlight}" stroke-width="5" stroke-opacity="0.26" />
        `;
    }

    if (movement === 'zoom_out') {
        return `
            <circle cx="640" cy="360" r="110" fill="none" stroke="${theme.highlight}" stroke-width="5" stroke-opacity="0.22" />
            <circle cx="640" cy="360" r="210" fill="none" stroke="${theme.highlight}" stroke-width="5" stroke-opacity="0.12" />
        `;
    }

    if (movement === 'rotate') {
        return `
            <path d="M820 240 A210 210 0 1 1 520 240" fill="none" stroke="${theme.highlight}" stroke-width="6" stroke-opacity="0.2" />
            <path d="M840 238 L810 262 L814 222 Z" fill="${theme.highlight}" fill-opacity="0.26" />
        `;
    }

    if (movement === 'pan') {
        return `
            <path d="M240 120 L1030 120" stroke="${theme.highlight}" stroke-width="6" stroke-opacity="0.2" stroke-dasharray="26 18" />
            <path d="M1040 120 L996 144 L1002 96 Z" fill="${theme.highlight}" fill-opacity="0.28" />
        `;
    }

    return variant === 'video'
        ? `
            <path d="M120 140 C320 110, 500 180, 690 150 C870 124, 1040 84, 1180 112" stroke="${theme.highlight}" stroke-width="6" stroke-opacity="0.18" fill="none" />
            <path d="M100 610 C280 560, 500 650, 760 590 C930 550, 1090 514, 1200 540" stroke="${theme.glow}" stroke-width="5" stroke-opacity="0.16" fill="none" />
        `
        : `
            <circle cx="212" cy="130" r="22" fill="${theme.highlight}" fill-opacity="0.12" />
            <circle cx="1080" cy="580" r="28" fill="${theme.glow}" fill-opacity="0.1" />
        `;
}

function createFinalArtwork() {
    const shotCount = currentState.storyboard.length;
    const totalDuration = currentState.storyboard.reduce((sum, shot) => sum + shot.duration, 0);
    const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
            <defs>
                <linearGradient id="finalBg" x1="0" x2="1" y1="0" y2="1">
                    <stop offset="0%" stop-color="#131a2a" />
                    <stop offset="55%" stop-color="#1f7a8c" />
                    <stop offset="100%" stop-color="#f4a261" />
                </linearGradient>
            </defs>
            <rect width="1280" height="720" fill="#081018" />
            <rect x="28" y="28" width="1224" height="664" rx="40" fill="url(#finalBg)" />
            <rect x="84" y="84" width="1112" height="552" rx="30" fill="#07101a" opacity="0.28" stroke="#ffffff" stroke-opacity="0.18" />
            <text x="110" y="150" fill="#f4e3c3" font-size="28" font-family="Arial, Helvetica, sans-serif" letter-spacing="5">FINAL DELIVERY</text>
            <text x="110" y="255" fill="#ffffff" font-size="74" font-family="Arial, Helvetica, sans-serif" font-weight="700">Composite Video Ready</text>
            <text x="110" y="345" fill="#ffffff" font-size="40" font-family="Arial, Helvetica, sans-serif">Shots ${shotCount}</text>
            <text x="110" y="405" fill="#ffffff" font-size="40" font-family="Arial, Helvetica, sans-serif">Duration ${totalDuration}s</text>
            <text x="110" y="560" fill="#f4e3c3" font-size="28" font-family="Arial, Helvetica, sans-serif">Storyboard images + shot videos + composition chain saved</text>
        </svg>
    `;

    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function escapeHtml(text) {
    return String(text)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
}

function escapeSvg(text) {
    return String(text)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&apos;');
}

function escapeSvgAttribute(text) {
    return String(text)
        .replaceAll('&', '&amp;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&apos;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;');
}

function shortenText(text, maxLength) {
    if (!text) {
        return '';
    }

    return text.length > maxLength ? `${text.slice(0, maxLength)}...` : text;
}

function formatTime(isoString) {
    if (!isoString) {
        return '??';
    }

    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) {
        return '??';
    }

    return date.toLocaleString('zh-CN', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
    });
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

document.addEventListener('DOMContentLoaded', init);
