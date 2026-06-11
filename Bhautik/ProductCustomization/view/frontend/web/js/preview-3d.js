define(['bhautikThree'], function (THREE) {
    'use strict';

    function Preview3D(container, options) {
        this.container = typeof container === 'string' ? document.getElementById(container) : container;
        this.productImageUrl = (options && options.productImageUrl) || '';
        this.mockupType = (options && options.mockupType) || 'pouch';
        this.width = (options && options.width) || 280;
        this.height = (options && options.height) || 260;
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.meshGroup = null;
        this.texture = null;
        this.animationId = null;
        this.isDragging = false;
        this.lastX = 0;
        this.lastY = 0;
        this.rotationY = 0.35;
        this.rotationX = 0.08;
        this.autoRotate = true;
        this.cameraDistance = 4.6;
        this.initialized = false;
    }

    Preview3D.prototype.init = function () {
        if (!this.container || this.initialized) {
            return;
        }

        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0xeceef1);

        this.camera = new THREE.PerspectiveCamera(38, this.width / this.height, 0.1, 100);
        this.updateCameraPosition();

        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
        this.renderer.setSize(this.width, this.height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.container.innerHTML = '';
        this.container.appendChild(this.renderer.domElement);

        var ambient = new THREE.AmbientLight(0xffffff, 0.55);
        this.scene.add(ambient);

        var keyLight = new THREE.DirectionalLight(0xffffff, 0.95);
        keyLight.position.set(2, 4, 5);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        this.scene.add(keyLight);

        var rimLight = new THREE.DirectionalLight(0xffffff, 0.45);
        rimLight.position.set(-3, 2, -2);
        this.scene.add(rimLight);

        var fillLight = new THREE.DirectionalLight(0xf0f4ff, 0.35);
        fillLight.position.set(0, -2, 3);
        this.scene.add(fillLight);

        this.texture = new THREE.Texture();
        this.texture.colorSpace = THREE.SRGBColorSpace;

        this.meshGroup = this.mockupType === 'bag'
            ? this.createBagMockup()
            : this.createPouchMockup();
        this.scene.add(this.meshGroup);

        var floor = new THREE.Mesh(
            new THREE.CircleGeometry(3.5, 48),
            new THREE.ShadowMaterial({ opacity: 0.18 })
        );
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -1.45;
        floor.receiveShadow = true;
        this.scene.add(floor);

        this.bindInteraction();
        this.initialized = true;
        this.animate();
    };

    Preview3D.prototype.createCurvedPlane = function (w, h, depth, xSeg, ySeg) {
        var geo = new THREE.PlaneGeometry(w, h, xSeg || 40, ySeg || 40);
        var pos = geo.attributes.position;
        var halfW = w / 2;

        for (var i = 0; i < pos.count; i++) {
            var x = pos.getX(i);
            var nx = x / halfW;
            var curve = depth * (1 - nx * nx);
            pos.setZ(i, curve);
        }
        geo.computeVertexNormals();
        return geo;
    };

    Preview3D.prototype.createPouchMockup = function () {
        var group = new THREE.Group();
        var panelW = 2.35;
        var panelH = 2.75;
        var curve = 0.42;

        var frontMat = new THREE.MeshStandardMaterial({
            map: this.texture,
            roughness: 0.38,
            metalness: 0.02,
            side: THREE.DoubleSide
        });

        var front = new THREE.Mesh(this.createCurvedPlane(panelW, panelH, curve), frontMat);
        front.castShadow = true;
        front.receiveShadow = true;
        group.add(front);

        var sideMat = new THREE.MeshStandardMaterial({
            color: 0xc8cdd4,
            roughness: 0.72,
            metalness: 0.01
        });

        var leftSide = new THREE.Mesh(new THREE.PlaneGeometry(0.22, panelH), sideMat);
        leftSide.position.set(-panelW / 2 - 0.08, 0, 0.12);
        leftSide.rotation.y = 0.55;
        group.add(leftSide);

        var rightSide = leftSide.clone();
        rightSide.position.set(panelW / 2 + 0.08, 0, 0.12);
        rightSide.rotation.y = -0.55;
        group.add(rightSide);

        var gussetMat = new THREE.MeshStandardMaterial({ color: 0xb8bdc6, roughness: 0.8 });
        var bottom = new THREE.Mesh(new THREE.PlaneGeometry(panelW * 0.85, 0.28), gussetMat);
        bottom.rotation.x = Math.PI / 2;
        bottom.position.set(0, -panelH / 2 - 0.06, 0.08);
        group.add(bottom);

        var topSeal = new THREE.Mesh(
            new THREE.PlaneGeometry(panelW * 0.92, 0.14),
            new THREE.MeshStandardMaterial({ color: 0xd8dce2, roughness: 0.65 })
        );
        topSeal.position.set(0, panelH / 2 + 0.04, curve * 0.25);
        topSeal.rotation.x = -0.12;
        group.add(topSeal);

        group.position.y = 0.05;
        return group;
    };

    Preview3D.prototype.createBagMockup = function () {
        var group = new THREE.Group();
        var panelW = 2.1;
        var panelH = 2.5;
        var curve = 0.28;

        var frontMat = new THREE.MeshStandardMaterial({
            map: this.texture,
            roughness: 0.45,
            metalness: 0.03,
            side: THREE.DoubleSide
        });

        var front = new THREE.Mesh(this.createCurvedPlane(panelW, panelH, curve, 36, 36), frontMat);
        front.castShadow = true;
        group.add(front);

        var bodyMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.7 });

        if (this.productImageUrl) {
            var loader = new THREE.TextureLoader();
            loader.setCrossOrigin('anonymous');
            var tex = loader.load(this.productImageUrl);
            tex.colorSpace = THREE.SRGBColorSpace;
            bodyMat = new THREE.MeshStandardMaterial({
                map: tex,
                roughness: 0.65,
                metalness: 0.02
            });
        }

        var back = new THREE.Mesh(this.createCurvedPlane(panelW * 0.98, panelH * 0.98, curve * 0.6, 24, 24), bodyMat);
        back.position.z = -0.32;
        back.rotation.y = Math.PI;
        group.add(back);

        var left = new THREE.Mesh(new THREE.PlaneGeometry(0.35, panelH * 0.95), bodyMat);
        left.position.set(-panelW / 2 - 0.05, 0, -0.08);
        left.rotation.y = Math.PI / 2;
        group.add(left);

        var right = left.clone();
        right.position.set(panelW / 2 + 0.05, 0, -0.08);
        right.rotation.y = -Math.PI / 2;
        group.add(right);

        var bottom = new THREE.Mesh(new THREE.PlaneGeometry(panelW * 0.75, 0.3), bodyMat);
        bottom.rotation.x = Math.PI / 2;
        bottom.position.set(0, -panelH / 2 - 0.05, -0.05);
        group.add(bottom);

        group.position.y = 0.08;
        return group;
    };

    Preview3D.prototype.updateCameraPosition = function () {
        if (!this.camera) {
            return;
        }
        this.camera.position.set(0, 0.15, this.cameraDistance);
        this.camera.lookAt(0, 0, 0);
    };

    Preview3D.prototype.bindInteraction = function () {
        var self = this;
        var el = this.renderer.domElement;

        function onPointerDown(clientX, clientY) {
            self.isDragging = true;
            self.lastX = clientX;
            self.lastY = clientY;
        }

        function onPointerMove(clientX, clientY) {
            if (!self.isDragging) {
                return;
            }
            var dx = (clientX - self.lastX) * 0.008;
            var dy = (clientY - self.lastY) * 0.005;
            self.rotationY += dx;
            self.rotationX = Math.max(-0.35, Math.min(0.35, self.rotationX + dy));
            self.lastX = clientX;
            self.lastY = clientY;
        }

        el.addEventListener('mousedown', function (e) {
            onPointerDown(e.clientX, e.clientY);
        });
        window.addEventListener('mouseup', function () {
            self.isDragging = false;
        });
        window.addEventListener('mousemove', function (e) {
            onPointerMove(e.clientX, e.clientY);
        });

        el.addEventListener('touchstart', function (e) {
            if (e.touches.length) {
                onPointerDown(e.touches[0].clientX, e.touches[0].clientY);
            }
        }, { passive: true });
        el.addEventListener('touchmove', function (e) {
            if (e.touches.length) {
                onPointerMove(e.touches[0].clientX, e.touches[0].clientY);
            }
        }, { passive: true });
        el.addEventListener('touchend', function () {
            self.isDragging = false;
        });
    };

    Preview3D.prototype.updateFromCanvas = function (dataUrl) {
        if (!this.initialized) {
            this.init();
        }
        if (!dataUrl || !this.texture) {
            return;
        }

        var self = this;
        var img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = function () {
            self.texture.image = img;
            self.texture.needsUpdate = true;
        };
        img.src = dataUrl;
    };

    Preview3D.prototype.toggleAutoRotate = function () {
        this.autoRotate = !this.autoRotate;
        return this.autoRotate;
    };

    Preview3D.prototype.setAutoRotate = function (enabled) {
        this.autoRotate = !!enabled;
    };

    Preview3D.prototype.zoomIn = function () {
        this.cameraDistance = Math.max(3.2, this.cameraDistance - 0.35);
        this.updateCameraPosition();
    };

    Preview3D.prototype.zoomOut = function () {
        this.cameraDistance = Math.min(6.5, this.cameraDistance + 0.35);
        this.updateCameraPosition();
    };

    Preview3D.prototype.animate = function () {
        var self = this;
        this.animationId = requestAnimationFrame(function tick() {
            self.animationId = requestAnimationFrame(tick);
            if (self.meshGroup) {
                if (self.autoRotate && !self.isDragging) {
                    self.rotationY += 0.007;
                }
                self.meshGroup.rotation.y = self.rotationY;
                self.meshGroup.rotation.x = self.rotationX;
            }
            if (self.renderer && self.scene && self.camera) {
                self.renderer.render(self.scene, self.camera);
            }
        });
    };

    Preview3D.prototype.destroy = function () {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
        if (this.renderer) {
            this.renderer.dispose();
        }
        this.initialized = false;
    };

    return Preview3D;
});
