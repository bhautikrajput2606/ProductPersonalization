<?php
declare(strict_types=1);

namespace Bhautik\ProductCustomization\Block\Designer;

use Bhautik\ProductCustomization\Helper\Data as ConfigHelper;
use Magento\Catalog\Api\ProductRepositoryInterface;
use Magento\Catalog\Helper\Image as ImageHelper;
use Magento\Framework\Exception\NoSuchEntityException;
use Magento\Framework\Pricing\Helper\Data as PriceHelper;
use Magento\Framework\Serialize\Serializer\Json;
use Magento\Framework\View\Element\Template;
use Magento\Framework\View\Element\Template\Context;
use Magento\Store\Model\StoreManagerInterface;

class Index extends Template
{
    private ?\Magento\Catalog\Api\Data\ProductInterface $product = null;

    public function __construct(
        Context $context,
        private readonly ProductRepositoryInterface $productRepository,
        private readonly ConfigHelper $configHelper,
        private readonly PriceHelper $priceHelper,
        private readonly ImageHelper $imageHelper,
        private readonly Json $json,
        private readonly StoreManagerInterface $storeManager,
        array $data = []
    ) {
        parent::__construct($context, $data);
    }

    public function getProduct(): ?\Magento\Catalog\Api\Data\ProductInterface
    {
        if ($this->product !== null) {
            return $this->product;
        }

        $productId = (int)$this->getRequest()->getParam('id');
        if (!$productId) {
            return null;
        }

        try {
            $storeId = (int)$this->storeManager->getStore()->getId();
            $this->product = $this->productRepository->getById($productId, false, $storeId);
        } catch (NoSuchEntityException) {
            return null;
        }

        return $this->product;
    }

    public function getBrandName(): string
    {
        return $this->configHelper->getBrandName();
    }

    public function isIntroTourEnabled(): bool
    {
        return $this->configHelper->isIntroTourEnabled();
    }

    public function getFormattedPrice(): string
    {
        $product = $this->getProduct();
        if (!$product) {
            return '';
        }
        return $this->priceHelper->currency($product->getFinalPrice(), true, false);
    }

    public function getProductImageUrl(): string
    {
        $product = $this->getProduct();
        if (!$product) {
            return '';
        }
        return $this->imageHelper->init($product, 'product_page_image_large')->getUrl();
    }

    public function getProductOptionsJson(): string
    {
        $product = $this->getProduct();
        if (!$product) {
            return '[]';
        }

        $options = [];
        foreach ($product->getOptions() as $option) {
            $values = [];
            if ($option->getValues()) {
                foreach ($option->getValues() as $value) {
                    $price = (float)$value->getPrice();
                    $title = $value->getTitle();
                    if ($price > 0) {
                        $title .= ' +' . $this->priceHelper->currency($price, true, false);
                    }
                    $values[] = [
                        'id' => $value->getOptionTypeId(),
                        'title' => $title,
                        'price' => $price,
                    ];
                }
            }

            $options[] = [
                'id' => $option->getId(),
                'title' => $option->getTitle(),
                'type' => $option->getType(),
                'is_require' => (bool)$option->getIsRequire(),
                'values' => $values,
            ];
        }

        return $this->json->serialize($options);
    }

    public function getDesignerConfigJson(): string
    {
        $product = $this->getProduct();
        $config = [
            'productId' => $product ? (int)$product->getId() : 0,
            'sku' => $product ? $product->getSku() : '',
            'name' => $product ? $product->getName() : '',
            'price' => $product ? (float)$product->getFinalPrice() : 0,
            'formattedPrice' => $this->getFormattedPrice(),
            'imageUrl' => $this->getProductImageUrl(),
            'options' => $product ? json_decode($this->getProductOptionsJson(), true) : [],
            'addToCartUrl' => $this->getUrl('productcustomization/cart/add'),
            'cartUrl' => $this->getUrl('checkout/cart'),
            'homeUrl' => $this->getUrl(''),
            'formKey' => $this->getFormKey(),
            'enableIntroTour' => $this->isIntroTourEnabled(),
            'brandName' => $this->getBrandName(),
            'designoPreviewUrl' => $this->getUrl('productcustomization/preview/designo', ['id' => $product ? (int)$product->getId() : 0]),
            'mockupType' => $this->resolveMockupType($product),
            'clipartBaseUrl' => $this->getViewFileUrl('Bhautik_ProductCustomization::images/clipart/'),
            'clipartItems' => [
                ['file' => 'star.svg', 'label' => 'Star'],
                ['file' => 'heart.svg', 'label' => 'Heart'],
                ['file' => 'arrow.svg', 'label' => 'Arrow'],
                ['file' => 'music.svg', 'label' => 'Music'],
            ],
            'textArtItems' => [
                ['text' => 'SALE', 'fontSize' => 48, 'fontWeight' => 'bold', 'fill' => '#ef4444', 'stroke' => '#ffffff', 'strokeWidth' => 2],
                ['text' => 'NEW', 'fontSize' => 42, 'fontWeight' => 'bold', 'fill' => '#7c3aed', 'fontFamily' => 'Impact'],
                ['text' => 'Love', 'fontSize' => 36, 'fontStyle' => 'italic', 'fill' => '#ec4899', 'fontFamily' => 'Georgia'],
                ['text' => 'VIP', 'fontSize' => 40, 'fontWeight' => 'bold', 'fill' => '#f59e0b', 'stroke' => '#111827', 'strokeWidth' => 1],
                ['text' => 'Custom', 'fontSize' => 32, 'fontWeight' => '600', 'fill' => '#0ea5e9'],
                ['text' => 'Est. 2024', 'fontSize' => 22, 'fill' => '#374151', 'fontFamily' => 'Courier New'],
            ],
        ];

        return $this->json->serialize($config);
    }

    private function resolveMockupType(?\Magento\Catalog\Api\Data\ProductInterface $product): string
    {
        if (!$product) {
            return 'pouch';
        }

        $name = strtolower($product->getName() . ' ' . $product->getSku());
        if (preg_match('/backpack|shoulder\s*pack|duffle|duffel|tote|messenger|bag/i', $name)) {
            return 'bag';
        }

        if (preg_match('/pouch|zipper|sachet|packet|wrapper/i', $name)) {
            return 'pouch';
        }

        return 'pouch';
    }
}
