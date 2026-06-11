<?php
declare(strict_types=1);

namespace Bhautik\ProductCustomization\Controller\Preview;

use Magento\Catalog\Api\ProductRepositoryInterface;
use Magento\Framework\App\Action\HttpGetActionInterface;
use Magento\Framework\App\Config\ScopeConfigInterface;
use Magento\Framework\Controller\Result\JsonFactory;
use Magento\Framework\Module\Manager as ModuleManager;
use Magento\Store\Model\ScopeInterface;
use Magento\Store\Model\StoreManagerInterface;

/**
 * Returns 3D preview URL from DesignO when Designnbuy_W2p is configured.
 */
class Designo implements HttpGetActionInterface
{
    private const XML_DOMAIN = 'base/studio_button_label/domain';
    private const XML_CLIENT_ID = 'base/studio_button_label/platform_client_id';
    private const XML_CLIENT_SECRET = 'base/studio_button_label/platform_client_secret';

    public function __construct(
        private readonly JsonFactory $jsonFactory,
        private readonly ProductRepositoryInterface $productRepository,
        private readonly StoreManagerInterface $storeManager,
        private readonly ScopeConfigInterface $scopeConfig,
        private readonly ModuleManager $moduleManager,
        private readonly \Magento\Framework\App\RequestInterface $request
    ) {
    }

    public function execute()
    {
        $result = $this->jsonFactory->create();

        if (!$this->moduleManager->isEnabled('Designnbuy_W2p')) {
            return $result->setData(['success' => false, 'message' => 'DesignO not enabled']);
        }

        $productId = (int)$this->request->getParam('id');
        if (!$productId) {
            return $result->setData(['success' => false, 'message' => 'Missing product id']);
        }

        $domain = rtrim((string)$this->scopeConfig->getValue(self::XML_DOMAIN, ScopeInterface::SCOPE_STORE), '/');
        $clientId = (string)$this->scopeConfig->getValue(self::XML_CLIENT_ID, ScopeInterface::SCOPE_STORE);
        $clientSecret = (string)$this->scopeConfig->getValue(self::XML_CLIENT_SECRET, ScopeInterface::SCOPE_STORE);

        if ($domain === '' || $clientId === '' || $clientSecret === '') {
            return $result->setData(['success' => false, 'message' => 'DesignO not configured']);
        }

        try {
            $storeId = (int)$this->storeManager->getStore()->getId();
            $product = $this->productRepository->getById($productId, false, $storeId);
            $storeUrl = $this->storeManager->getStore()->getBaseUrl();

            $token = $this->fetchToken($domain, $clientId, $clientSecret, $storeId);
            if (!$token) {
                return $result->setData(['success' => false, 'message' => 'Could not get DesignO token']);
            }

            $params = [
                'sku' => $product->getSku(),
                'id' => $product->getId(),
                'storeId' => $storeId,
                'store_url' => $storeUrl,
                'preview' => 1,
                'mode' => '3d'
            ];

            $url = $domain . '/api/product/is-product-customized?' . http_build_query($params);

            $ch = curl_init($url);
            curl_setopt_array($ch, [
                CURLOPT_POST => true,
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_HTTPHEADER => [
                    'Content-Type: application/json',
                    'Authorization: ' . $token
                ],
                CURLOPT_POSTFIELDS => json_encode(['SKU' => $product->getSku()]),
                CURLOPT_TIMEOUT => 20,
            ]);
            $response = curl_exec($ch);
            curl_close($ch);

            $data = json_decode((string)$response, true);
            if (!empty($data['url'])) {
                $previewUrl = $data['url'];
                if (strpos($previewUrl, 'preview') === false) {
                    $previewUrl .= (strpos($previewUrl, '?') !== false ? '&' : '?') . 'preview=1';
                }
                return $result->setData([
                    'success' => true,
                    'url' => $previewUrl,
                    'source' => 'designo'
                ]);
            }

            return $result->setData(['success' => false, 'message' => 'No preview URL from DesignO']);
        } catch (\Exception $e) {
            return $result->setData(['success' => false, 'message' => $e->getMessage()]);
        }
    }

    private function fetchToken(string $domain, string $clientId, string $clientSecret, int $storeId): string
    {
        $ch = curl_init(rtrim($domain, '/') . '/api/ecomm-token');
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POSTFIELDS => [
                'storeId' => $storeId,
                'clientId' => $clientId,
                'clientSecret' => $clientSecret,
            ],
            CURLOPT_TIMEOUT => 15,
        ]);
        $result = curl_exec($ch);
        curl_close($ch);
        $data = json_decode((string)$result, true);
        return $data['token'] ?? '';
    }
}
