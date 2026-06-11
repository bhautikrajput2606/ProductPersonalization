<?php
declare(strict_types=1);

namespace Bhautik\ProductCustomization\Block\Product;

use Bhautik\ProductCustomization\Helper\Data as ConfigHelper;
use Magento\Catalog\Api\ProductRepositoryInterface;
use Magento\Catalog\Block\Product\Context;
use Magento\Catalog\Block\Product\View;
use Magento\Catalog\Helper\Product as ProductHelper;
use Magento\Catalog\Model\ProductTypes\ConfigInterface;
use Magento\Customer\Model\Session as CustomerSession;
use Magento\Framework\Json\EncoderInterface as JsonEncoderInterface;
use Magento\Framework\Locale\FormatInterface;
use Magento\Framework\Pricing\PriceCurrencyInterface;
use Magento\Framework\Stdlib\StringUtils;
use Magento\Framework\Url\EncoderInterface as UrlEncoderInterface;

class CustomizeButtons extends View
{
    public function __construct(
        Context $context,
        UrlEncoderInterface $urlEncoder,
        JsonEncoderInterface $jsonEncoder,
        StringUtils $string,
        ProductHelper $productHelper,
        ConfigInterface $productTypeConfig,
        FormatInterface $localeFormat,
        CustomerSession $customerSession,
        ProductRepositoryInterface $productRepository,
        PriceCurrencyInterface $priceCurrency,
        private readonly ConfigHelper $configHelper,
        array $data = []
    ) {
        parent::__construct(
            $context,
            $urlEncoder,
            $jsonEncoder,
            $string,
            $productHelper,
            $productTypeConfig,
            $localeFormat,
            $customerSession,
            $productRepository,
            $priceCurrency,
            $data
        );
    }

    public function isModuleEnabled(): bool
    {
        return $this->configHelper->isEnabled();
    }

    public function getPersonalizeUrl(): string
    {
        return $this->getUrl('productcustomization/index/index', [
            'id' => $this->getProduct()->getId()
        ]);
    }

    public function getPersonalizeLabel(): string
    {
        return $this->configHelper->getPersonalizeButtonLabel();
    }

    public function getPersonalizeDescription(): string
    {
        return $this->configHelper->getPersonalizeButtonDescription();
    }

    public function getAddToCartLabel(): string
    {
        return $this->configHelper->getAddToCartButtonLabel();
    }

    public function getAddToCartDescription(): string
    {
        return $this->configHelper->getAddToCartButtonDescription();
    }
}
