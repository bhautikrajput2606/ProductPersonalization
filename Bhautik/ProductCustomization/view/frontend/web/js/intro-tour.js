define([
    'jquery',
    'bhautikIntro'
], function ($, introJs) {
    'use strict';

    var TOUR_STEPS = [
        {
            element: '.bhautik-tool-nav',
            title: 'Tool Panel',
            intro: 'Product settings, add text, clipart, codes, shapes, upload photos. Switch design or choose another page layout.',
            position: 'right'
        },
        {
            element: '.bhautik-tool-nav-item[data-panel="info"]',
            title: 'Info',
            intro: 'View product details, SKU, size, and configure product options like Size, Material, Lamination, and Quantity.',
            position: 'right'
        },
        {
            element: '.bhautik-tool-nav-item[data-panel="text"]',
            title: 'Text',
            intro: 'Add and edit text on your design. Use presets for Heading, Sub Heading, Body Text, or curved text.',
            position: 'right'
        },
        {
            element: '.bhautik-tool-nav-item[data-panel="art"]',
            title: 'Art',
            intro: 'Draw shapes, add clipart, and use drawing tools to create custom artwork on the canvas.',
            position: 'right'
        },
        {
            element: '.bhautik-tool-nav-item[data-panel="photos"]',
            title: 'Photos',
            intro: 'Upload your own images from computer or mobile. Supported formats: JPG, PNG, AI, EPS, PDF.',
            position: 'right'
        },
        {
            element: '.bhautik-tool-nav-item[data-panel="codes"]',
            title: 'Codes',
            intro: 'Generate QR codes and barcodes for URLs, text, email, or phone numbers.',
            position: 'right'
        },
        {
            element: '.bhautik-tool-nav-item[data-panel="background"]',
            title: 'Background',
            intro: 'Change the canvas background using colors (RGB/CMYK) or background images from the library.',
            position: 'right'
        },
        {
            element: '.bhautik-canvas-area',
            title: 'Design Canvas',
            intro: 'This is your design workspace. Drag, resize, and edit elements. Green lines show Safe zone, red lines show Cut zone.',
            position: 'left'
        },
        {
            element: '.bhautik-utility-nav',
            title: 'Utility Tools',
            intro: 'Access Settings, Preview, and Layers panels to manage your design.',
            position: 'left'
        },
        {
            element: '.bhautik-utility-item[data-utility="settings"]',
            title: 'Settings',
            intro: 'Toggle grid, ruler, bleed, cut, and safe zone guides. Reset or delete all design elements.',
            position: 'left'
        },
        {
            element: '.bhautik-utility-item[data-utility="preview"]',
            title: 'Preview',
            intro: 'Preview your design in 2D or 3D before adding to cart.',
            position: 'left'
        },
        {
            element: '.bhautik-utility-item[data-utility="layers"]',
            title: 'Layers',
            intro: 'Manage all design elements. Reorder, hide, lock, duplicate, or delete layers.',
            position: 'left'
        },
        {
            element: '.bhautik-header',
            title: 'Header Actions',
            intro: 'Save your design, share it, view price, and proceed to cart review when finished.',
            position: 'bottom'
        }
    ];

    return {
        start: function () {
            if (typeof introJs !== 'function') {
                return;
            }

            introJs().setOptions({
                steps: TOUR_STEPS,
                showProgress: true,
                showBullets: true,
                exitOnOverlayClick: false,
                nextLabel: 'Next',
                prevLabel: 'Prev',
                doneLabel: 'Done',
                hidePrev: true,
                scrollToElement: true,
                overlayOpacity: 0.6
            }).start();
        },

        restart: function () {
            this.start();
        }
    };
});
