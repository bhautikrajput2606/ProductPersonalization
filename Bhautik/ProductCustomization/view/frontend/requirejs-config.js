var config = {
    paths: {
        'bhautikIntro': 'Bhautik_ProductCustomization/js/lib/intro.min',
        'bhautikFabric': 'Bhautik_ProductCustomization/js/lib/fabric.min',
        'bhautikThree': 'Bhautik_ProductCustomization/js/lib/three.min'
    },
    shim: {
        'bhautikIntro': { exports: 'introJs' },
        'bhautikFabric': { exports: 'fabric' }
    },
    map: {
        '*': {
            'bhautikDesignerApp': 'Bhautik_ProductCustomization/js/designer-app',
            'bhautikIntroTour': 'Bhautik_ProductCustomization/js/intro-tour',
            'bhautikPreview3d': 'Bhautik_ProductCustomization/js/preview-3d'
        }
    }
};
