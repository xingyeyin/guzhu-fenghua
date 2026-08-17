/**
 * model_viewer.js - 古建筑3D模型通用查看器
 * 封装 GLB 加载、拖拽旋转缩放、自动旋转逻辑
 * 支持 Three.js r150+，适配手机微信端触控
 *
 * 用法:
 *   <div id="viewer-container"></div>
 *   <script src="js/model_viewer.js"></script>
 *   <script>
 *     ModelViewer.init('#viewer-container', {
 *       modelUrl: 'buildings/build01.glb',
 *       autoRotate: true,
 *       bgColor: 0xf5efe6
 *     });
 *   </script>
 */

const ModelViewer = (function () {
  'use strict';

  let scene, camera, renderer, controls;
  let currentModel = null;
  let mixer = null;
  let clock = null;
  let animationId = null;
  let container = null;
  let options = {};

  // 默认配置
  const DEFAULTS = {
    modelUrl: '',
    autoRotate: true,
    rotateSpeed: 1.0,
    bgColor: 0xf5efe6,        // 匹配古筑风华暖色背景
    ambientIntensity: 0.8,
    directionalIntensity: 1.2,
    cameraDistance: 5,
    minDistance: 1,
    maxDistance: 20,
    loadingText: '模型加载中...',
    progressColor: '#2D5F54',
    onError: null,
    onLoaded: null
  };

  /**
   * 初始化查看器
   * @param {string|HTMLElement} selector - 容器选择器或元素
   * @param {object} userOptions - 用户配置
   */
  function init(selector, userOptions) {
    options = Object.assign({}, DEFAULTS, userOptions);

    if (typeof selector === 'string') {
      container = document.querySelector(selector);
    } else {
      container = selector;
    }

    if (!container) {
      console.error('[ModelViewer] 容器元素不存在:', selector);
      return;
    }

    // 创建进度遮罩
    _createLoadingOverlay();

    // 初始化 Three.js 场景
    _initScene();

    // 加载模型
    if (options.modelUrl) {
      loadModel(options.modelUrl);
    }

    return {
      loadModel: loadModel,
      dispose: dispose,
      resetCamera: resetCamera,
      setAutoRotate: setAutoRotate,
      getScene: () => scene
    };
  }

  function _createLoadingOverlay() {
    const overlay = document.createElement('div');
    overlay.id = 'mv-loading';
    overlay.style.cssText = `
      position: absolute; top: 0; left: 0; width: 100%; height: 100%;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      background: rgba(0,0,0,0.05); z-index: 100; transition: opacity 0.5s;
    `;

    const spinner = document.createElement('div');
    spinner.style.cssText = `
      width: 48px; height: 48px; border: 4px solid rgba(45,95,84,0.2);
      border-top-color: ${options.progressColor}; border-radius: 50%;
      animation: mv-spin 0.8s linear infinite;
    `;

    const text = document.createElement('div');
    text.textContent = options.loadingText;
    text.style.cssText = `
      margin-top: 16px; color: #555; font-size: 14px; font-family: "Noto Serif SC", serif;
    `;

    overlay.appendChild(spinner);
    overlay.appendChild(text);
    container.style.position = 'relative';
    container.appendChild(overlay);

    // 注入旋转动画
    if (!document.getElementById('mv-spinner-style')) {
      const style = document.createElement('style');
      style.id = 'mv-spinner-style';
      style.textContent = `@keyframes mv-spin { to { transform: rotate(360deg); } }`;
      document.head.appendChild(style);
    }
  }

  function _hideLoading() {
    const overlay = document.getElementById('mv-loading');
    if (overlay) {
      overlay.style.opacity = '0';
      setTimeout(() => overlay.remove(), 500);
    }
  }

  function _initScene() {
    // 场景
    scene = new THREE.Scene();
    scene.background = new THREE.Color(options.bgColor);

    // 时钟
    clock = new THREE.Clock();

    // 相机
    const aspect = container.clientWidth / Math.max(container.clientHeight, 1);
    camera = new THREE.PerspectiveCamera(45, aspect, 0.01, 1000);
    camera.position.set(0, 2, options.cameraDistance);

    // 渲染器
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // 灯光
    const ambientLight = new THREE.AmbientLight(0xffffff, options.ambientIntensity);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, options.directionalIntensity);
    dirLight.position.set(5, 10, 7);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0x8899bb, 0.4);
    fillLight.position.set(-5, 3, -5);
    scene.add(fillLight);

    // 地面参考（半透明）
    _addGroundHelper();

    // 轨道控制器 - 触控友好
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.rotateSpeed = 0.8;
    controls.zoomSpeed = 1.2;
    controls.panSpeed = 0.8;
    controls.autoRotate = options.autoRotate;
    controls.autoRotateSpeed = options.rotateSpeed;
    controls.minDistance = options.minDistance;
    controls.maxDistance = options.maxDistance;
    controls.enablePan = true;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN
    };

    // 渲染循环
    function animate() {
      animationId = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      if (mixer) mixer.update(delta);
      controls.update();
      renderer.render(scene, camera);
    }
    animate();

    // 响应式
    window.addEventListener('resize', _onResize);
  }

  function _addGroundHelper() {
    // 微妙的网格地面
    const gridHelper = new THREE.GridHelper(10, 20, 0x999999, 0xdddddd);
    gridHelper.material.opacity = 0.15;
    gridHelper.material.transparent = true;
    gridHelper.position.y = -0.01;
    scene.add(gridHelper);
  }

  function _onResize() {
    if (!container || !renderer || !camera) return;
    const w = container.clientWidth;
    const h = Math.max(container.clientHeight, 1);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  /**
   * 加载 GLB/GLTF 模型
   * @param {string} url - 模型文件路径
   */
  function loadModel(url) {
    if (!url) return;

    // 移除旧模型
    if (currentModel) {
      scene.remove(currentModel);
      if (currentModel.traverse) {
        currentModel.traverse(child => {
          if (child.geometry) child.geometry.dispose();
          if (child.material) {
            if (Array.isArray(child.material)) {
              child.material.forEach(m => m.dispose());
            } else {
              child.material.dispose();
            }
          }
        });
      }
      currentModel = null;
      mixer = null;
    }

    const loader = new THREE.GLTFLoader();

    // 加载 DRACO 解码器（如果可用）
    try {
      const dracoLoader = new THREE.DRACOLoader();
      dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
      loader.setDRACOLoader(dracoLoader);
    } catch (e) {
      // DRACO 不可用时使用标准加载
    }

    loader.load(
      url,
      function (gltf) {
        currentModel = gltf.scene;

        // 自动缩放居中
        _fitModelToView(currentModel);

        // 启用阴影
        currentModel.traverse(child => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });

        scene.add(currentModel);

        // 动画
        if (gltf.animations && gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(currentModel);
          gltf.animations.forEach(clip => {
            mixer.clipAction(clip).play();
          });
        }

        _hideLoading();
        if (typeof options.onLoaded === 'function') {
          options.onLoaded(currentModel);
        }
      },
      function (progress) {
        if (progress.total > 0) {
          const pct = Math.round((progress.loaded / progress.total) * 100);
          const textEl = document.querySelector('#mv-loading div:last-child');
          if (textEl) textEl.textContent = `模型加载中... ${pct}%`;
        }
      },
      function (error) {
        console.error('[ModelViewer] 模型加载失败:', error);
        _hideLoading();
        _showError();
        if (typeof options.onError === 'function') {
          options.onError(error);
        }
      }
    );
  }

  function _fitModelToView(model) {
    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);

    if (maxDim === 0) return;

    // 缩放使模型适合视野
    const targetSize = 3;
    const scale = targetSize / maxDim;
    model.scale.setScalar(scale);

    // 重新计算包围盒，居中
    const newBox = new THREE.Box3().setFromObject(model);
    const newCenter = newBox.getCenter(new THREE.Vector3());
    model.position.sub(newCenter);
    model.position.y += newBox.getSize(new THREE.Vector3()).y / 2;

    // 调整相机距离
    const distance = Math.max(newBox.getSize(new THREE.Vector3()).length(), 2) * 1.8;
    camera.position.set(0, distance * 0.4, distance);
    camera.lookAt(0, 0, 0);
    if (controls) {
      controls.target.set(0, 0, 0);
      controls.minDistance = distance * 0.3;
      controls.maxDistance = distance * 5;
      controls.update();
    }
  }

  function _showError() {
    const msg = document.createElement('div');
    msg.style.cssText = `
      position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
      text-align: center; color: #999; font-size: 15px; font-family: "Noto Serif SC", serif;
    `;
    msg.innerHTML = '<i class="fas fa-exclamation-triangle" style="font-size:36px;color:#2D5F54;margin-bottom:12px;display:block"></i>模型加载失败，请检查文件路径';
    container.appendChild(msg);
  }

  /**
   * 销毁查看器，释放资源
   */
  function dispose() {
    if (animationId) cancelAnimationFrame(animationId);
    window.removeEventListener('resize', _onResize);

    if (renderer) {
      renderer.dispose();
      if (renderer.domElement && renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    }

    if (controls) controls.dispose();

    scene = null;
    camera = null;
    renderer = null;
    controls = null;
    currentModel = null;
    mixer = null;
  }

  /**
   * 重置相机位置
   */
  function resetCamera() {
    if (controls && camera) {
      camera.position.set(0, 2, options.cameraDistance);
      controls.target.set(0, 0, 0);
      controls.update();
    }
  }

  /**
   * 设置是否自动旋转
   */
  function setAutoRotate(enabled) {
    if (controls) {
      controls.autoRotate = !!enabled;
    }
  }

  // 公开接口
  return { init, loadModel, dispose, resetCamera, setAutoRotate };
})();
