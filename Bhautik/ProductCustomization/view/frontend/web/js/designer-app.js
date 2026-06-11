define([
    'jquery',
    'bhautikFabric',
    'bhautikIntroTour',
    'bhautikPreview3d',
    'mage/translate'
], function ($, fabric, introTour, Preview3D, $t) {
    'use strict';

    return function () {
        var $el = $('#bhautik-designer-app');
        if (!$el.length) {
            return;
        }

        var appConfig = JSON.parse($el.attr('data-config') || '{}');
        var canvas = null;
        var zoom = 1;
        var history = [];
        var historyIndex = -1;
        var isLoading = false;
        var myUploadedImages = [];
        var selectedOptionPrices = {};
        var productBgImage = null;
        var preview3d = null;
        var designoLoaded = false;
        var designoAvailable = null;

        var COMBINATIONS = [
            'Say Yes to new adventure', 'NIGHT OF THE DEAD', 'Live Life Loud',
            'Dream Big', 'Stay Wild', 'Good Vibes Only', 'Never Give Up',
            'Create Your Story', 'Made With Love', 'Custom Design'
        ];

        var CLIPART = [
            { icon: '★', label: 'Star' }, { icon: '♥', label: 'Heart' },
            { icon: '☀', label: 'Sun' }, { icon: '☂', label: 'Umbrella' },
            { icon: '✿', label: 'Flower' }, { icon: '⚡', label: 'Bolt' },
            { icon: '☕', label: 'Coffee' }, { icon: '🎵', label: 'Music' },
            { icon: '🏠', label: 'Home' }, { icon: '🎁', label: 'Gift' },
            { icon: '🎂', label: 'Cake' }, { icon: '⚽', label: 'Ball' }
        ];

        var GALLERY_IMAGES = [
            'https://images.unsplash.com/photo-1511381939415-e44015470634?w=200',
            'https://images.unsplash.com/photo-1606312619070-d48b4cbc6b36?w=200',
            'https://images.unsplash.com/photo-1549007953-94c954281ee3?w=200',
            'https://images.unsplash.com/photo-1481391319762-47dff72954d9?w=200'
        ];

        if (appConfig.imageUrl) {
            GALLERY_IMAGES.unshift(appConfig.imageUrl);
        }

        var BG_PATTERNS = [
            'https://images.unsplash.com/photo-1557683316-973673baf926?w=100',
            'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=100',
            'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100'
        ];

        function init() {
            initCanvas();
            bindTabs();
            bindNavigation();
            renderProductOptions();
            bindTextTools();
            bindArtTools();
            bindPhotos();
            bindCodes();
            bindBackground();
            bindUtility();
            bindHeader();
            bindCartReview();
            bind3DControls();
            populateCombos();
            populateTextArt();
            populateClipart();
            populateGallery();
            populateBgLibrary();
            loadProductImage(function () {
                loadDefaultDesign();
                if (appConfig.enableIntroTour) {
                    setTimeout(function () { introTour.start(); }, 800);
                }
            });
        }

        function initCanvas() {
            canvas = new fabric.Canvas('bhautik-design-canvas', {
                width: 480,
                height: 320,
                backgroundColor: '#f3f4f6',
                preserveObjectStacking: true
            });

            canvas.on('object:added', function () { if (!isLoading) { saveHistory(); updateLayers(); } });
            canvas.on('object:modified', function () { if (!isLoading) { saveHistory(); updateLayers(); } });
            canvas.on('object:removed', function () { if (!isLoading) { saveHistory(); updateLayers(); } });
            canvas.on('selection:created', onTextSelect);
            canvas.on('selection:updated', onTextSelect);
        }

        function onTextSelect(e) {
            var obj = e.selected && e.selected[0];
            if (obj && (obj.type === 'textbox' || obj.type === 'i-text' || obj.type === 'text')) {
                $('#bhautik-text-edit').val(obj.text || '');
                if (obj.fontSize) {
                    $('#bhautik-font-size').val(obj.fontSize);
                }
                if (obj.fill && typeof obj.fill === 'string') {
                    $('#bhautik-text-color').val(obj.fill);
                }
            }
            updateLayers();
        }

        function loadProductImage(callback) {
            if (!appConfig.imageUrl) {
                drawGuides();
                if (callback) callback();
                return;
            }

            isLoading = true;
            fabric.Image.fromURL(appConfig.imageUrl, function (img) {
                var scale = Math.min(
                    (canvas.width * 0.85) / img.width,
                    (canvas.height * 0.85) / img.height
                );
                img.set({
                    left: canvas.width / 2,
                    top: canvas.height / 2,
                    originX: 'center',
                    originY: 'center',
                    scaleX: scale,
                    scaleY: scale,
                    selectable: true,
                    name: 'Product Image',
                    bhautikType: 'product-base'
                });
                productBgImage = img;
                canvas.add(img);
                canvas.sendToBack(img);
                drawGuides();
                isLoading = false;
                updateLayers();
                saveHistory();
                if (callback) callback();
            }, { crossOrigin: 'anonymous' });
        }

        function drawGuides() {
            var w = canvas.width;
            var h = canvas.height;
            var safe = 20;
            var cut = 10;

            ['guide-safe', 'guide-cut'].forEach(function (name) { removeGuide(name); });

            canvas.add(new fabric.Rect({
                left: safe, top: safe, width: w - safe * 2, height: h - safe * 2,
                fill: 'transparent', stroke: '#22c55e', strokeDashArray: [5, 5],
                strokeWidth: 1, selectable: false, evented: false, name: 'guide-safe'
            }));
            canvas.add(new fabric.Rect({
                left: cut, top: cut, width: w - cut * 2, height: h - cut * 2,
                fill: 'transparent', stroke: '#ef4444', strokeDashArray: [5, 5],
                strokeWidth: 1, selectable: false, evented: false, name: 'guide-cut'
            }));
            canvas.getObjects().filter(function (o) {
                return o.name && o.name.indexOf('guide-') === 0;
            }).forEach(function (o) { canvas.sendToBack(o); });
            if (productBgImage) {
                canvas.sendToBack(productBgImage);
            }
            canvas.renderAll();
        }

        function removeGuide(name) {
            canvas.getObjects().filter(function (o) { return o.name === name; }).forEach(function (o) {
                canvas.remove(o);
            });
        }

        function loadDefaultDesign() {
            isLoading = true;
            var cx = canvas.width / 2;
            var cy = canvas.height / 2;

            var diamond = new fabric.Polygon([
                { x: 0, y: -40 }, { x: 40, y: 0 }, { x: 0, y: 40 }, { x: -40, y: 0 }
            ], {
                left: cx, top: cy, originX: 'center', originY: 'center',
                fill: '#ffffff', stroke: '#92400e', strokeWidth: 2, name: 'Diamond'
            });

            var texts = [
                { text: 'Pure', top: cy - 35, size: 20, weight: 'bold', name: 'Pure' },
                { text: 'Cocoa', top: cy - 12, size: 16, weight: 'normal', name: 'Cocoa' },
                { text: 'Chocolate', top: cy + 8, size: 13, weight: 'normal', name: 'Chocolate' }
            ];

            canvas.add(diamond);
            texts.forEach(function (t) {
                canvas.add(new fabric.Textbox(t.text, {
                    left: cx, top: t.top, originX: 'center', originY: 'center',
                    fontSize: t.size, fontWeight: t.weight, fill: '#5c2d0c',
                    width: 120, textAlign: 'center', name: t.name
                }));
            });

            isLoading = false;
            canvas.renderAll();
            updateLayers();
            saveHistory();
            updatePreview();
        }

        function bindTabs() {
            $el.on('click', '.bhautik-tabs .bhautik-tab[data-tab-target]', function (e) {
                e.preventDefault();
                var $tab = $(this);
                var target = $tab.data('tab-target');
                var $group = $tab.closest('.bhautik-tabs');

                $group.find('.bhautik-tab').removeClass('active');
                $tab.addClass('active');

                var $panel = $tab.closest('.bhautik-panel');
                $panel.find('.bhautik-tab-pane').removeClass('active');
                $panel.find('#' + target).addClass('active');
            });

            $el.on('click', '.bhautik-preview-tab[data-preview-mode]', function (e) {
                e.preventDefault();
                var mode = $(this).data('preview-mode');
                $('.bhautik-preview-tab').removeClass('active');
                $(this).addClass('active');

                if (mode === '3d') {
                    $('#bhautik-preview-2d').addClass('hidden');
                    $('#bhautik-preview-3d').removeClass('hidden');
                    update3DPreview();
                } else {
                    $('#bhautik-preview-3d').addClass('hidden');
                    $('#bhautik-preview-2d').removeClass('hidden');
                    updatePreview();
                }
            });
        }

        function bindNavigation() {
            $el.on('click', '.bhautik-tool-nav-item', function () {
                var panel = $(this).data('panel');
                $('.bhautik-tool-nav-item').removeClass('active');
                $(this).addClass('active');
                $('.bhautik-panel').removeClass('active');
                $('#panel-' + panel).addClass('active');
            });
        }

        function renderProductOptions() {
            var $container = $('#bhautik-product-options').empty();

            (appConfig.options || []).forEach(function (opt) {
                var $field = $('<div class="bhautik-field"></div>');
                var label = opt.title + (opt.is_require ? ' <span class="required">*</span>' : '');
                $field.append('<label>' + label + '</label>');

                if (opt.values && opt.values.length) {
                    var $select = $('<select class="bhautik-select bhautik-option-select"></select>')
                        .attr('data-option-id', opt.id);
                    opt.values.forEach(function (val) {
                        $select.append($('<option></option>').val(val.id).attr('data-price', val.price).text(val.title));
                    });
                    $field.append($select);
                    selectedOptionPrices[opt.id] = parseFloat(opt.values[0].price) || 0;
                } else {
                    $field.append($('<input type="text" class="bhautik-input bhautik-option-input"/>').attr('data-option-id', opt.id));
                }
                $container.append($field);
            });

            $container.on('change', '.bhautik-option-select', function () {
                selectedOptionPrices[$(this).data('option-id')] = parseFloat($(this).find(':selected').data('price')) || 0;
                updateTotalPrice();
            });
        }

        function updateTotalPrice() {
            var total = appConfig.price || 0;
            var qty = parseInt($('#bhautik-qty').val(), 10) || 1;
            Object.keys(selectedOptionPrices).forEach(function (k) {
                total += selectedOptionPrices[k];
            });
            total *= qty;
            $('#bhautik-header-price, #bhautik-review-total').text('$' + total.toFixed(2));
        }

        function bindTextTools() {
            var presets = {
                heading: { fontSize: 32, fontWeight: 'bold' },
                subheading: { fontSize: 24, fontWeight: '600' },
                body: { fontSize: 16 },
                paragraph: { fontSize: 14 },
                curve: { fontSize: 18, fontStyle: 'italic' }
            };

            $el.on('click', '.bhautik-preset-btn', function () {
                var style = presets[$(this).data('preset')] || presets.body;
                addTextToCanvas('Your Text', style);
            });

            $('#bhautik-add-text').on('click', function () {
                var val = $('#bhautik-text-edit').val();
                if (val) {
                    addTextToCanvas(val, { fontSize: parseInt($('#bhautik-font-size').val(), 10) || 18 });
                    $('#bhautik-text-edit').val('');
                }
            });

            $('#bhautik-text-edit').on('input', function () {
                var obj = canvas.getActiveObject();
                if (obj && (obj.type === 'textbox' || obj.type === 'i-text')) {
                    obj.set('text', $(this).val());
                    canvas.renderAll();
                    updatePreview();
                }
            });

            $('#bhautik-font-size').on('input', function () {
                var obj = canvas.getActiveObject();
                if (obj && obj.type === 'textbox') {
                    obj.set('fontSize', parseInt($(this).val(), 10));
                    canvas.renderAll();
                }
            });

            $('#bhautik-text-color').on('input', function () {
                var obj = canvas.getActiveObject();
                if (obj) {
                    obj.set('fill', $(this).val());
                    canvas.renderAll();
                }
            });

            $('#bhautik-combo-search').on('input', function () {
                var q = $(this).val().toLowerCase();
                $('#bhautik-combo-grid .bhautik-combo-item').each(function () {
                    $(this).toggle($(this).text().toLowerCase().indexOf(q) !== -1);
                });
            });
        }

        function addTextToCanvas(text, extraStyle) {
            var style = extraStyle || {};
            var tb = new fabric.Textbox(text, Object.assign({
                left: 100, top: 100, fill: $('#bhautik-text-color').val() || '#000',
                width: 200, name: 'Text'
            }, style));
            if (style.stroke) {
                tb.set('stroke', style.stroke);
                tb.set('strokeWidth', style.strokeWidth || 1);
            }
            canvas.add(tb);
            canvas.setActiveObject(tb);
            canvas.renderAll();
            updatePreview();
        }

        function bindArtTools() {
            $el.on('click', '.bhautik-art-tool', function () {
                $('.bhautik-art-tool').removeClass('active');
                $(this).addClass('active');
                var shape = $(this).data('shape');
                var obj;

                switch (shape) {
                    case 'rect':
                        obj = new fabric.Rect({ left: 100, top: 100, width: 80, height: 60, fill: 'transparent', stroke: '#000', strokeWidth: 2, name: 'Rectangle' });
                        break;
                    case 'rect-fill':
                        obj = new fabric.Rect({ left: 100, top: 100, width: 80, height: 60, fill: '#7c3aed', name: 'Rectangle' });
                        break;
                    case 'circle':
                        obj = new fabric.Circle({ left: 100, top: 100, radius: 40, fill: 'transparent', stroke: '#000', strokeWidth: 2, name: 'Circle' });
                        break;
                    case 'circle-fill':
                        obj = new fabric.Circle({ left: 100, top: 100, radius: 40, fill: '#7c3aed', name: 'Circle' });
                        break;
                    case 'line':
                        obj = new fabric.Line([50, 50, 200, 50], { stroke: '#000', strokeWidth: 2, name: 'Line' });
                        break;
                    case 'triangle':
                        obj = new fabric.Triangle({ left: 100, top: 100, width: 80, height: 80, fill: '#7c3aed', name: 'Triangle' });
                        break;
                    case 'star':
                        obj = new fabric.Text('★', { left: 150, top: 150, fontSize: 48, fill: '#f59e0b', name: 'Star' });
                        break;
                    case 'pencil':
                        canvas.isDrawingMode = !canvas.isDrawingMode;
                        canvas.freeDrawingBrush.color = '#000';
                        canvas.freeDrawingBrush.width = 3;
                        return;
                    default:
                        return;
                }

                if (obj) {
                    canvas.isDrawingMode = false;
                    canvas.add(obj);
                    canvas.setActiveObject(obj);
                    canvas.renderAll();
                    updatePreview();
                }
            });

            $('#bhautik-clipart-search').on('input', function () {
                var q = $(this).val().toLowerCase();
                $('#bhautik-clipart-grid .bhautik-clipart-item').each(function () {
                    $(this).toggle($(this).data('label').toLowerCase().indexOf(q) !== -1);
                });
            });
        }

        function bindPhotos() {
            $('#bhautik-photo-upload').on('change', function (e) {
                if (!$('#bhautik-image-rights').is(':checked')) {
                    alert($t('Please confirm you have rights to use your images.'));
                    $(this).val('');
                    return;
                }
                var file = e.target.files[0];
                if (file) {
                    addImageFromFile(file);
                }
                $(this).val('');
            });

            $('#bhautik-upload-label').on('dragover', function (e) {
                e.preventDefault();
                $(this).addClass('bhautik-drag-over');
            }).on('dragleave drop', function (e) {
                e.preventDefault();
                $(this).removeClass('bhautik-drag-over');
                if (e.type === 'drop' && e.originalEvent.dataTransfer.files.length) {
                    if (!$('#bhautik-image-rights').is(':checked')) {
                        alert($t('Please confirm you have rights to use your images.'));
                        return;
                    }
                    addImageFromFile(e.originalEvent.dataTransfer.files[0]);
                }
            });

            $('#bhautik-image-rights, #bhautik-rights-label').on('click', function (e) {
                e.stopPropagation();
            });
        }

        function addImageFromFile(file) {
            if (!file || !file.type.match(/^image\//)) {
                alert($t('Please upload a valid image file.'));
                return;
            }
            var reader = new FileReader();
            reader.onload = function (ev) {
                myUploadedImages.push(ev.target.result);
                renderMyImages();
                addImageToCanvas(ev.target.result, 'Uploaded Image');
            };
            reader.readAsDataURL(file);
        }

        function addImageToCanvas(src, name) {
            fabric.Image.fromURL(src, function (img) {
                var scale = Math.min(150 / img.width, 150 / img.height, 1);
                img.set({
                    left: 60, top: 60, scaleX: scale, scaleY: scale, name: name || 'Image'
                });
                canvas.add(img);
                canvas.setActiveObject(img);
                canvas.renderAll();
                updatePreview();
            }, { crossOrigin: 'anonymous' });
        }

        function populateGallery() {
            var $grid = $('#bhautik-gallery-grid').empty();
            GALLERY_IMAGES.forEach(function (url, i) {
                var $item = $('<div class="bhautik-gallery-item"></div>');
                $item.append($('<img/>').attr('src', url).attr('alt', 'Gallery ' + i));
                $item.on('click', function () {
                    addImageToCanvas(url, 'Gallery Image');
                });
                $grid.append($item);
            });
        }

        function renderMyImages() {
            var $grid = $('#bhautik-myimages-grid').empty();
            if (!myUploadedImages.length) {
                $('#bhautik-myimages-empty').removeClass('hidden');
                return;
            }
            $('#bhautik-myimages-empty').addClass('hidden');
            myUploadedImages.forEach(function (src, i) {
                var $item = $('<div class="bhautik-gallery-item"></div>');
                $item.append($('<img/>').attr('src', src).attr('alt', 'My image ' + i));
                $item.on('click', function () {
                    addImageToCanvas(src, 'My Image');
                });
                $grid.append($item);
            });
        }

        function bindCodes() {
            var qrLabels = {
                url: 'URL', text: 'Plain Text', email: 'Email Address', phone: 'Telephone Number'
            };
            var qrPlaceholders = {
                url: 'https://www.example.com',
                text: 'Enter your text',
                email: 'email@example.com',
                phone: '+1234567890'
            };

            $el.on('click', '.bhautik-qr-type', function () {
                var type = $(this).data('type');
                $('.bhautik-qr-type').removeClass('active');
                $(this).addClass('active');
                $('#bhautik-qr-label').text(qrLabels[type] || 'Value');
                $('#bhautik-qr-value').attr('placeholder', qrPlaceholders[type] || '');
            });

            $('#bhautik-generate-qr').on('click', function () {
                var type = $('.bhautik-qr-type.active').data('type') || 'url';
                var val = $('#bhautik-qr-value').val() || 'https://example.com';
                var data = val;

                if (type === 'email') {
                    data = 'mailto:' + val;
                } else if (type === 'phone') {
                    data = 'tel:' + val;
                }

                var qrUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=' + encodeURIComponent(data);
                fabric.Image.fromURL(qrUrl, function (img) {
                    img.set({ left: 280, top: 180, scaleX: 0.9, scaleY: 0.9, name: 'QR Code' });
                    canvas.add(img);
                    canvas.renderAll();
                    updatePreview();
                }, { crossOrigin: 'anonymous' });
            });
        }

        function bindBackground() {
            $('#bhautik-bg-color, #bhautik-bg-hex').on('input change', function () {
                var color = $(this).val();
                $('#bhautik-bg-color').val(color);
                $('#bhautik-bg-hex').val(color);
            });

            $('#bhautik-apply-bg').on('click', function () {
                canvas.setBackgroundColor($('#bhautik-bg-hex').val(), function () {
                    canvas.renderAll();
                    updatePreview();
                });
            });
        }

        function populateBgLibrary() {
            var $lib = $('#bhautik-bg-library').empty();
            BG_PATTERNS.forEach(function (url) {
                var $item = $('<div class="bhautik-gallery-item"></div>');
                $item.append($('<img/>').attr('src', url));
                $item.on('click', function () {
                    fabric.Image.fromURL(url, function (img) {
                        canvas.setBackgroundImage(img, canvas.renderAll.bind(canvas), {
                            scaleX: canvas.width / img.width,
                            scaleY: canvas.height / img.height
                        });
                        updatePreview();
                    }, { crossOrigin: 'anonymous' });
                });
                $lib.append($item);
            });
        }

        function bindUtility() {
            $el.on('click', '.bhautik-utility-item', function () {
                var utility = $(this).data('utility');
                $('.bhautik-utility-item').removeClass('active');
                $(this).addClass('active');
                $('.bhautik-utility-content').removeClass('active').addClass('hidden');
                $('#utility-' + utility).removeClass('hidden').addClass('active');
                if (utility === 'preview') {
                    updatePreview();
                }
            });

            $('#bhautik-show-safe').on('change', function () {
                toggleGuide('guide-safe', $(this).is(':checked'));
            });
            $('#bhautik-show-cut').on('change', function () {
                toggleGuide('guide-cut', $(this).is(':checked'));
            });

            $('#bhautik-delete-all').on('click', function () {
                if (!confirm($t('Delete all design elements?'))) return;
                getDesignObjects().forEach(function (o) { canvas.remove(o); });
                canvas.renderAll();
                updateLayers();
                updatePreview();
            });

            $('#bhautik-reset-design').on('click', function () {
                if (!confirm($t('Reset design to default?'))) return;
                isLoading = true;
                getDesignObjects().forEach(function (o) { canvas.remove(o); });
                isLoading = false;
                loadProductImage(function () {
                    loadDefaultDesign();
                });
            });
        }

        function toggleGuide(name, visible) {
            canvas.getObjects().forEach(function (o) {
                if (o.name === name) {
                    o.visible = visible;
                }
            });
            canvas.renderAll();
        }

        function getDesignObjects() {
            return canvas.getObjects().filter(function (o) {
                return !o.name || o.name.indexOf('guide-') !== 0;
            });
        }

        function bindHeader() {
            $('#bhautik-undo').on('click', undo);
            $('#bhautik-redo').on('click', redo);
            $('#bhautik-help').on('click', function () { introTour.restart(); });
            $('#bhautik-save').on('click', function () {
                try {
                    localStorage.setItem('bhautik_design_' + appConfig.productId, JSON.stringify(canvas.toJSON(['name', 'bhautikType'])));
                    alert($t('Design saved successfully.'));
                } catch (err) {
                    alert($t('Could not save design.'));
                }
            });
            $('#bhautik-share').on('click', openShare);
            $('#bhautik-close-share, #bhautik-copy-share').on('click', function (e) {
                if ($(this).attr('id') === 'bhautik-close-share') {
                    $('#bhautik-share-modal').addClass('hidden');
                } else {
                    copyShareLink();
                }
            });
            $('#bhautik-zoom-in').on('click', function () { setZoom(zoom + 0.1); });
            $('#bhautik-zoom-out').on('click', function () { setZoom(zoom - 0.1); });
            $('#bhautik-qty').on('change input', updateTotalPrice);
            $('#bhautik-paste').on('click', function () {
                navigator.clipboard.readText().then(function (text) {
                    if (text) addTextToCanvas(text, { fontSize: 16 });
                }).catch(function () {
                    alert($t('Clipboard access denied.'));
                });
            });
            $('#bhautik-remove-bg').on('click', function () {
                var obj = canvas.getActiveObject();
                if (obj && obj.type === 'image') {
                    canvas.setBackgroundColor('#ffffff', canvas.renderAll.bind(canvas));
                }
            });
        }

        function openShare() {
            var key = 'bhautik_share_' + appConfig.productId + '_' + Date.now();
            try {
                localStorage.setItem(key, JSON.stringify(canvas.toJSON(['name', 'bhautikType'])));
            } catch (e) { /* ignore */ }
            var url = window.location.href.split('?')[0] + '?id=' + appConfig.productId + '&share=' + key;
            $('#bhautik-share-url').val(url);
            $('#bhautik-share-modal').removeClass('hidden');
        }

        function copyShareLink() {
            var $input = $('#bhautik-share-url');
            $input[0].select();
            $input[0].setSelectionRange(0, 99999);
            if (navigator.clipboard) {
                navigator.clipboard.writeText($input.val()).then(function () {
                    alert($t('Link copied to clipboard!'));
                });
            } else {
                document.execCommand('copy');
                alert($t('Link copied to clipboard!'));
            }
        }

        function setZoom(z) {
            zoom = Math.max(0.5, Math.min(2, z));
            canvas.setZoom(zoom);
            $('#bhautik-zoom-level').text(Math.round(zoom * 100) + '%');
            canvas.renderAll();
        }

        function saveHistory() {
            if (!canvas || isLoading) return;
            var json = JSON.stringify(canvas.toJSON(['name', 'bhautikType']));
            history = history.slice(0, historyIndex + 1);
            history.push(json);
            if (history.length > 30) {
                history.shift();
            } else {
                historyIndex++;
            }
        }

        function undo() {
            if (historyIndex > 0) {
                historyIndex--;
                loadHistoryState(history[historyIndex]);
            }
        }

        function redo() {
            if (historyIndex < history.length - 1) {
                historyIndex++;
                loadHistoryState(history[historyIndex]);
            }
        }

        function loadHistoryState(json) {
            isLoading = true;
            canvas.loadFromJSON(json, function () {
                isLoading = false;
                canvas.renderAll();
                updateLayers();
                updatePreview();
            });
        }

        function updateLayers() {
            var $list = $('#bhautik-layers-list').empty();
            var objects = getDesignObjects().slice().reverse();

            objects.forEach(function (obj, idx) {
                var name = obj.name || obj.type || ('Layer ' + (idx + 1));
                var $item = $('<li class="bhautik-layer-item" draggable="true"></li>')
                    .attr('data-idx', idx)
                    .attr('data-fabric-idx', canvas.getObjects().indexOf(obj));

                $item.append('<span class="bhautik-layer-drag">☰</span>');
                $item.append('<span class="bhautik-layer-name">' + name + '</span>');

                var $actions = $('<div class="bhautik-layer-actions"></div>');
                $actions.append('<button type="button" data-action="visibility" title="Toggle">' + (obj.visible !== false ? '👁' : '🚫') + '</button>');
                $actions.append('<button type="button" data-action="delete" title="Delete">🗑</button>');
                $item.append($actions);

                $item.on('click', '.bhautik-layer-name, .bhautik-layer-drag', function (e) {
                    e.stopPropagation();
                    canvas.setActiveObject(obj);
                    canvas.renderAll();
                    $('.bhautik-layer-item').removeClass('active');
                    $item.addClass('active');
                });

                $actions.find('[data-action="delete"]').on('click', function (e) {
                    e.stopPropagation();
                    canvas.remove(obj);
                    canvas.renderAll();
                });

                $actions.find('[data-action="visibility"]').on('click', function (e) {
                    e.stopPropagation();
                    obj.visible = obj.visible === false;
                    canvas.renderAll();
                    updateLayers();
                });

                $item.on('dragstart', function (e) {
                    e.originalEvent.dataTransfer.setData('text/plain', canvas.getObjects().indexOf(obj));
                    $item.addClass('bhautik-dragging');
                });
                $item.on('dragend', function () {
                    $item.removeClass('bhautik-dragging');
                });
                $item.on('dragover', function (e) {
                    e.preventDefault();
                    $item.addClass('bhautik-drag-over');
                });
                $item.on('dragleave', function () {
                    $item.removeClass('bhautik-drag-over');
                });
                $item.on('drop', function (e) {
                    e.preventDefault();
                    $item.removeClass('bhautik-drag-over');
                    var fromIdx = parseInt(e.originalEvent.dataTransfer.getData('text/plain'), 10);
                    var toObj = obj;
                    var toIdx = canvas.getObjects().indexOf(toObj);
                    if (fromIdx !== toIdx && !isNaN(fromIdx)) {
                        var movingObj = canvas.item(fromIdx);
                        canvas.moveTo(movingObj, toIdx);
                        canvas.renderAll();
                        updateLayers();
                        saveHistory();
                    }
                });

                $list.append($item);
            });
        }

        function getCanvasPreviewDataUrl(multiplier) {
            return canvas.toDataURL({ format: 'png', multiplier: multiplier || 0.5 });
        }

        function updatePreview() {
            var previewCanvas = document.getElementById('bhautik-preview-canvas');
            if (!previewCanvas) {
                return;
            }
            previewCanvas.width = 200;
            previewCanvas.height = 130;
            var dataUrl = getCanvasPreviewDataUrl(0.5);
            var ctx = previewCanvas.getContext('2d');
            var img = new Image();
            img.onload = function () {
                ctx.clearRect(0, 0, 200, 130);
                ctx.drawImage(img, 0, 0, 200, 130);
            };
            img.src = dataUrl;

            if ($('#bhautik-preview-3d').is(':visible') && preview3d) {
                preview3d.updateFromCanvas(getCanvasPreviewDataUrl(1));
            }
        }

        function initThreePreview() {
            if (preview3d) {
                return;
            }
            var viewport = document.getElementById('bhautik-3d-viewport');
            if (!viewport) {
                return;
            }
            preview3d = new Preview3D(viewport, {
                productImageUrl: appConfig.imageUrl,
                mockupType: appConfig.mockupType || 'pouch',
                width: viewport.clientWidth || 280,
                height: 260
            });
            preview3d.init();
            preview3d.updateFromCanvas(getCanvasPreviewDataUrl(1));
        }

        function loadDesignoPreview(callback) {
            if (designoAvailable === false) {
                if (callback) {
                    callback(false);
                }
                return;
            }
            if (designoLoaded) {
                if (callback) {
                    callback(designoAvailable === true);
                }
                return;
            }

            $.getJSON(appConfig.designoPreviewUrl).done(function (res) {
                designoLoaded = true;
                if (res && res.success && res.url) {
                    designoAvailable = true;
                    $('#bhautik-designo-iframe').attr('src', res.url);
                    $('#bhautik-3d-designo').removeClass('hidden');
                    $('#bhautik-3d-viewport').addClass('hidden');
                    $('#bhautik-3d-toolbar').addClass('hidden');
                } else {
                    designoAvailable = false;
                    $('#bhautik-3d-designo').addClass('hidden');
                    $('#bhautik-3d-viewport').removeClass('hidden');
                    $('#bhautik-3d-toolbar').removeClass('hidden');
                    initThreePreview();
                }
                if (callback) {
                    callback(designoAvailable === true);
                }
            }).fail(function () {
                designoLoaded = true;
                designoAvailable = false;
                $('#bhautik-3d-designo').addClass('hidden');
                $('#bhautik-3d-viewport').removeClass('hidden');
                $('#bhautik-3d-toolbar').removeClass('hidden');
                initThreePreview();
                if (callback) {
                    callback(false);
                }
            });
        }

        function update3DPreview() {
            loadDesignoPreview(function (usingDesigno) {
                if (!usingDesigno) {
                    initThreePreview();
                    if (preview3d) {
                        preview3d.updateFromCanvas(getCanvasPreviewDataUrl(1));
                    }
                }
            });
        }

        function bind3DControls() {
            $('#bhautik-3d-zoom-in').on('click', function () {
                if (preview3d) {
                    preview3d.zoomIn();
                }
            });
            $('#bhautik-3d-zoom-out').on('click', function () {
                if (preview3d) {
                    preview3d.zoomOut();
                }
            });
            $('#bhautik-3d-rotate-toggle').on('click', function () {
                if (!preview3d) {
                    return;
                }
                var rotating = preview3d.toggleAutoRotate();
                var $btn = $(this);
                $btn.toggleClass('active', rotating);
                $btn.find('.bhautik-3d-icon-pause').toggleClass('hidden', !rotating);
                $btn.find('.bhautik-3d-icon-play').toggleClass('hidden', rotating);
                $btn.attr('title', rotating ? $t('Pause rotation') : $t('Play rotation'));
            });
        }

        function populateCombos() {
            var $grid = $('#bhautik-combo-grid').empty();
            COMBINATIONS.forEach(function (text) {
                var $item = $('<div class="bhautik-combo-item"></div>').text(text);
                $item.on('click', function () {
                    addTextToCanvas(text, { fontSize: 16, fontFamily: 'Impact', fill: '#fff' });
                });
                $grid.append($item);
            });
        }

        function populateTextArt() {
            var $grid = $('#bhautik-textart-grid').empty();
            (appConfig.textArtItems || []).forEach(function (item) {
                var $el = $('<div class="bhautik-textart-item"></div>').text(item.text);
                $el.css({
                    fontSize: Math.min(item.fontSize || 24, 28) + 'px',
                    fontWeight: item.fontWeight || 'normal',
                    fontStyle: item.fontStyle || 'normal',
                    color: item.fill || '#000',
                    fontFamily: item.fontFamily || 'inherit'
                });
                $el.on('click', function () {
                    var style = Object.assign({ name: 'Text Art: ' + item.text }, item);
                    addTextToCanvas(item.text, style);
                });
                $grid.append($el);
            });
        }

        function populateClipart() {
            var $grid = $('#bhautik-clipart-grid').empty();
            var clipartItems = appConfig.clipartItems || [];

            clipartItems.forEach(function (item) {
                var url = (appConfig.clipartBaseUrl || '') + item.file;
                var $el = $('<div class="bhautik-clipart-item bhautik-clipart-img"></div>')
                    .attr('data-label', item.label);
                $el.append($('<img/>').attr('src', url).attr('alt', item.label));
                $el.on('click', function () {
                    addImageToCanvas(url, 'Clipart: ' + item.label);
                });
                $grid.append($el);
            });

            CLIPART.forEach(function (item) {
                var $el = $('<div class="bhautik-clipart-item"></div>')
                    .text(item.icon)
                    .attr('data-label', item.label);
                $el.on('click', function () {
                    canvas.add(new fabric.Text(item.icon, {
                        left: 150, top: 150, fontSize: 48, name: 'Clipart: ' + item.label
                    }));
                    canvas.renderAll();
                    updatePreview();
                });
                $grid.append($el);
            });
        }

        function bindCartReview() {
            $('#bhautik-open-cart-review').on('click', openCartReview);
            $('#bhautik-close-cart-review').on('click', function () {
                $('#bhautik-cart-review-modal').addClass('hidden');
            });

            $('#bhautik-review-checkbox').on('change click', function () {
                $('#bhautik-proceed-cart').prop('disabled', !this.checked);
            });

            $('#bhautik-review-artwork').on('click', function (e) {
                e.preventDefault();
                var dataUrl = canvas.toDataURL({ format: 'png', quality: 0.8 });
                $('#bhautik-review-preview-img').attr('src', dataUrl);
                $('#bhautik-review-preview-wrap').toggleClass('hidden');
            });

            $('#bhautik-proceed-cart').on('click', function (e) {
                e.preventDefault();
                if (!$('#bhautik-review-checkbox').is(':checked')) {
                    alert($t('Please confirm artwork details.'));
                    return;
                }
                addToCart();
            });
        }

        function openCartReview() {
            var $tbody = $('#bhautik-review-options').empty();
            var rows = [['SKU', appConfig.sku], ['Product', appConfig.name]];

            $('.bhautik-option-select').each(function () {
                var label = $(this).closest('.bhautik-field').find('label').text().replace('*', '').trim();
                rows.push([label, $(this).find(':selected').text()]);
            });
            rows.push(['Quantity', $('#bhautik-qty').val()]);

            rows.forEach(function (row) {
                $tbody.append('<tr><td>' + row[0] + '</td><td>' + row[1] + '</td></tr>');
            });

            updateTotalPrice();
            $('#bhautik-review-checkbox').prop('checked', false);
            $('#bhautik-proceed-cart').prop('disabled', true);
            $('#bhautik-review-preview-wrap').addClass('hidden');
            $('#bhautik-cart-review-modal').removeClass('hidden');
        }

        function addToCart() {
            var $btn = $('#bhautik-proceed-cart');
            $btn.prop('disabled', true).text($t('Adding...'));

            var options = {};
            $('.bhautik-option-select').each(function () {
                options[$(this).data('option-id')] = $(this).val();
            });

            var designJson = JSON.stringify(canvas.toJSON(['name', 'bhautikType']));
            var designPreview = canvas.toDataURL({ format: 'png', quality: 0.9, multiplier: 1 });

            $.ajax({
                url: appConfig.addToCartUrl,
                type: 'POST',
                dataType: 'json',
                data: {
                    form_key: $('#bhautik-form-key').val() || appConfig.formKey,
                    product: appConfig.productId,
                    qty: $('#bhautik-qty').val() || 1,
                    options: options,
                    design_json: designJson,
                    design_preview: designPreview
                }
            }).done(function (res) {
                if (res && res.success) {
                    window.location.href = appConfig.cartUrl;
                } else {
                    alert((res && res.message) || $t('Could not add to cart.'));
                    $btn.prop('disabled', false).text($t('Proceed'));
                }
            }).fail(function (xhr) {
                var msg = $t('Could not add to cart. Please try again.');
                try {
                    var res = JSON.parse(xhr.responseText);
                    if (res.message) msg = res.message;
                } catch (e) { /* ignore */ }
                alert(msg);
                $btn.prop('disabled', false).text($t('Proceed'));
            });
        }

        init();
    };
});
