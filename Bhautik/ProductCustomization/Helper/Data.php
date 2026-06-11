<?php
declare(strict_types=1);

namespace Bhautik\ProductCustomization\Helper;

use Magento\Framework\App\Helper\AbstractHelper;
use Magento\Store\Model\ScopeInterface;

class Data extends AbstractHelper
{
    private const XML_PATH_ENABLED = 'bhautik_productcustomization/general/enabled';
    private const XML_PATH_BRAND = 'bhautik_productcustomization/general/brand_name';
    private const XML_PATH_PERSONALIZE_LABEL = 'bhautik_productcustomization/general/personalize_button_label';
    private const XML_PATH_PERSONALIZE_DESC = 'bhautik_productcustomization/general/personalize_button_description';
    private const XML_PATH_ADDTOCART_LABEL = 'bhautik_productcustomization/general/addtocart_button_label';
    private const XML_PATH_ADDTOCART_DESC = 'bhautik_productcustomization/general/addtocart_button_description';
    private const XML_PATH_INTRO_TOUR = 'bhautik_productcustomization/general/enable_intro_tour';

    public function isEnabled(?int $storeId = null): bool
    {
        return $this->scopeConfig->isSetFlag(self::XML_PATH_ENABLED, ScopeInterface::SCOPE_STORE, $storeId);
    }

    public function getBrandName(?int $storeId = null): string
    {
        return (string)$this->scopeConfig->getValue(self::XML_PATH_BRAND, ScopeInterface::SCOPE_STORE, $storeId);
    }

    public function getPersonalizeButtonLabel(?int $storeId = null): string
    {
        return (string)$this->scopeConfig->getValue(self::XML_PATH_PERSONALIZE_LABEL, ScopeInterface::SCOPE_STORE, $storeId);
    }

    public function getPersonalizeButtonDescription(?int $storeId = null): string
    {
        return (string)$this->scopeConfig->getValue(self::XML_PATH_PERSONALIZE_DESC, ScopeInterface::SCOPE_STORE, $storeId);
    }

    public function getAddToCartButtonLabel(?int $storeId = null): string
    {
        return (string)$this->scopeConfig->getValue(self::XML_PATH_ADDTOCART_LABEL, ScopeInterface::SCOPE_STORE, $storeId);
    }

    public function getAddToCartButtonDescription(?int $storeId = null): string
    {
        return (string)$this->scopeConfig->getValue(self::XML_PATH_ADDTOCART_DESC, ScopeInterface::SCOPE_STORE, $storeId);
    }

    public function isIntroTourEnabled(?int $storeId = null): bool
    {
        return $this->scopeConfig->isSetFlag(self::XML_PATH_INTRO_TOUR, ScopeInterface::SCOPE_STORE, $storeId);
    }
}
