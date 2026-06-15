/**
 * Venbhas Gift Card — Hyvä product page fields (vanilla JS).
 */
(function () {
    'use strict';

    function trim(value) {
        return String(value || '').trim();
    }

    function updateHyvaPrice(productId, amount) {
        if (productId) {
            var priceRoot = document.querySelector(
                '.price-final_price[x-data*="initPrice' + productId + '"]'
            );
            if (priceRoot && priceRoot._x_dataStack && priceRoot._x_dataStack[0]) {
                var state = priceRoot._x_dataStack[0];
                state.initialFinalPrice = amount;
                state.calculatedFinalPrice = amount;
                state.calculatedFinalPriceWithCustomOptions = amount;
                return;
            }
        }

        var formatted = amount;
        if (typeof hyva !== 'undefined' && typeof hyva.formatPrice === 'function') {
            formatted = hyva.formatPrice(amount);
        }

        document.querySelectorAll('.price-final_price .final-price .price').forEach(function (el) {
            el.textContent = formatted;
        });
        document.querySelectorAll('.price-final_price meta[itemprop="price"]').forEach(function (el) {
            el.setAttribute('content', String(amount));
        });
    }

    function updateLumaPrice(form, amount, formatted) {
        var scope = form.closest('.product-info-main') || form;
        var priceBox = scope.querySelector('[data-role="priceBox"]');
        if (!priceBox) {
            return;
        }

        var productId = String(priceBox.getAttribute('data-product-id') || '');
        var wrapper = productId
            ? document.getElementById('product-price-' + productId)
            : priceBox.querySelector('[data-price-type="finalPrice"]');
        if (!wrapper) {
            wrapper = priceBox.querySelector('[data-price-type="finalPrice"]');
        }
        if (!wrapper) {
            return;
        }

        var priceText = wrapper.querySelector('.price');
        if (priceText) {
            priceText.textContent = formatted;
        }
        wrapper.setAttribute('data-price-amount', String(amount));
        var meta = priceBox.querySelector('meta[itemprop="price"]');
        if (meta) {
            meta.setAttribute('content', String(amount));
        }
    }

    function initRegionUpdater(config, form, isAddressActive) {
        var countrySelect = document.getElementById('venbhas_giftcard_delivery_country_id');
        var countryText = document.getElementById('venbhas_giftcard_delivery_country');
        var regionSelect = document.getElementById('venbhas_giftcard_delivery_region_id');
        var regionText = document.getElementById('venbhas_giftcard_delivery_region');
        var postcode = document.getElementById('venbhas_giftcard_delivery_postcode');

        if (!countrySelect || !regionSelect || !regionText) {
            return null;
        }

        var regionJson = config.regionJson || {};
        var usesRegionSelect = false;

        function syncCountryText() {
            if (!countryText) {
                return;
            }
            var option = countrySelect.options[countrySelect.selectedIndex];
            countryText.value = option ? trim(option.text) : '';
        }

        function syncRegionTextFromSelect() {
            if (!regionText) {
                return;
            }
            var option = regionSelect.options[regionSelect.selectedIndex];
            var value = regionSelect.value;
            var text = option ? trim(option.text) : '';
            if (value === '' || text.toLowerCase().indexOf('please select') === 0) {
                regionText.value = '';
                return;
            }
            regionText.value = text;
        }

        function clearRegionOptions() {
            while (regionSelect.options.length > 1) {
                regionSelect.remove(1);
            }
            regionSelect.value = '';
        }

        function setRegionFieldMode(useSelect, addressActive) {
            usesRegionSelect = !!useSelect;
            var regionField = regionSelect.closest('.field');
            var active = addressActive !== false;

            if (useSelect) {
                regionSelect.style.display = '';
                regionText.style.display = 'none';
                regionSelect.disabled = !active;
                // Keep text input enabled when address is active so delivery_region is submitted.
                regionText.disabled = !active;
                regionSelect.required = active;
                regionText.required = false;
                if (regionField) {
                    regionField.style.display = '';
                }
                syncRegionTextFromSelect();
            } else {
                clearRegionOptions();
                regionSelect.style.display = 'none';
                regionText.style.display = '';
                regionSelect.disabled = true;
                regionSelect.required = false;
                regionText.disabled = !active;
                regionText.required = active;
                if (regionField && !config.optionalRegionAllowed) {
                    regionField.style.display = 'none';
                } else if (regionField) {
                    regionField.style.display = '';
                }
            }
        }

        function updateRegions(countryId, addressActive) {
            clearRegionOptions();
            var regions = regionJson[countryId];
            var active = addressActive !== false;

            if (regions && typeof regions === 'object' && Object.keys(regions).length) {
                Object.keys(regions).forEach(function (regionKey) {
                    var regionData = regions[regionKey];
                    if (!regionData) {
                        return;
                    }
                    var option = document.createElement('option');
                    option.value = String(regionData.id || regionKey);
                    option.textContent = regionData.name || '';
                    regionSelect.appendChild(option);
                });
                setRegionFieldMode(true, active);
            } else {
                setRegionFieldMode(false, active);
            }

            if (postcode && Array.isArray(config.countriesWithOptionalZip)) {
                var zipRequired = active && config.countriesWithOptionalZip.indexOf(countryId) === -1;
                postcode.required = zipRequired;
            }
        }

        function refreshAddressFields(addressActive) {
            syncCountryText();
            updateRegions(countrySelect.value, addressActive);
        }

        countrySelect.addEventListener('change', function () {
            syncCountryText();
            regionText.value = '';
            updateRegions(countrySelect.value, isAddressActive());
        });

        regionSelect.addEventListener('change', syncRegionTextFromSelect);
        regionText.addEventListener('input', function () {
            regionSelect.value = '';
        });

        form.addEventListener('submit', function () {
            if (!isAddressActive()) {
                return;
            }

            document.querySelectorAll('#venbhas_giftcard_address_wrap .venbhas-gc-addr-input').forEach(function (input) {
                input.disabled = false;
            });

            syncCountryText();
            if (usesRegionSelect) {
                syncRegionTextFromSelect();
            }
        });

        refreshAddressFields(isAddressActive());

        return {
            refreshAddressFields: refreshAddressFields
        };
    }

    function initFieldset(fieldset) {
        var configNode = fieldset.querySelector('[data-venbhas-giftcard-config]');
        if (!configNode) {
            return;
        }

        var config;
        try {
            config = JSON.parse(configNode.textContent || '{}');
        } catch (e) {
            return;
        }

        var form = document.getElementById('product_addtocart_form');
        if (!form || !form.contains(fieldset)) {
            return;
        }

        var hiddenAmount = document.getElementById('venbhas_giftcard_amount');
        var wrap = fieldset.querySelector('.venbhas-giftcard-amounts');
        if (!hiddenAmount || !wrap) {
            return;
        }

        var otherWrap = wrap.querySelector('.venbhas-giftcard-other-wrap');
        var otherInput = wrap.querySelector('.venbhas-giftcard-other-input');
        var min = Number(config.min) || 0;
        var max = Number(config.max) || 0;
        var allowCustom = !!config.allowCustom;
        var currencySymbol = config.currencySymbol || '';
        var productId = Number(config.productId) || 0;

        function formatFallback(num) {
            if (isNaN(num)) {
                return '';
            }
            if (typeof hyva !== 'undefined' && typeof hyva.formatPrice === 'function') {
                return hyva.formatPrice(num);
            }
            return currencySymbol + Number(num).toFixed(2);
        }

        function setAmount(num, formatted) {
            if (isNaN(num) || num < min || num > max) {
                return;
            }
            hiddenAmount.value = String(num);
            updateHyvaPrice(productId, num);
            updateLumaPrice(form, num, formatted);
        }

        wrap.addEventListener('click', function (event) {
            var preset = event.target.closest('.venbhas-giftcard-preset');
            if (preset) {
                wrap.querySelectorAll('.venbhas-giftcard-preset').forEach(function (btn) {
                    btn.classList.remove('active');
                });
                preset.classList.add('active');
                if (otherWrap) {
                    otherWrap.style.display = 'none';
                }
                var amount = parseFloat(preset.getAttribute('data-amount'));
                var formatted = preset.getAttribute('data-formatted') || String(amount);
                setAmount(amount, formatted);
                return;
            }

            var otherBtn = event.target.closest('.venbhas-giftcard-other');
            if (otherBtn && allowCustom && otherWrap && otherInput) {
                wrap.querySelectorAll('.venbhas-giftcard-preset').forEach(function (btn) {
                    btn.classList.remove('active');
                });
                otherWrap.style.display = '';
                otherInput.focus();
            }
        });

        if (otherInput) {
            otherInput.addEventListener('input', function () {
                var value = parseFloat(otherInput.value);
                if (isNaN(value)) {
                    return;
                }
                setAmount(value, formatFallback(value));
            });
            otherInput.addEventListener('change', function () {
                var value = parseFloat(otherInput.value);
                if (isNaN(value)) {
                    return;
                }
                setAmount(value, formatFallback(value));
            });
        }

        var addressAlwaysVisible = config.offerAddress && !config.deliveryBothMode;

        function isAddressActive() {
            if (!config.offerAddress) {
                return false;
            }
            if (addressAlwaysVisible) {
                return true;
            }
            var checked = form.querySelector('input[name="venbhas_giftcard[delivery_type]"]:checked');
            return !!(checked && checked.value === config.physicalDeliveryValue);
        }

        var regionUpdater = initRegionUpdater(config, form, isAddressActive);

        var addressFieldIds = [
            'venbhas_giftcard_delivery_street',
            'venbhas_giftcard_delivery_city',
            'venbhas_giftcard_delivery_postcode',
            'venbhas_giftcard_delivery_country_id',
            'venbhas_giftcard_delivery_country'
        ];

        function setAddressInputsEnabled(enabled) {
            addressFieldIds.forEach(function (id) {
                var input = document.getElementById(id);
                if (!input) {
                    return;
                }
                input.disabled = !enabled;
                input.required = enabled;
                if (!enabled) {
                    input.value = '';
                }
            });
        }

        function setGiftcardAddressVisible(show) {
            var addressWrap = document.getElementById('venbhas_giftcard_address_wrap');
            if (!addressWrap) {
                return;
            }

            if (!show) {
                addressWrap.querySelectorAll('.venbhas-gc-addr-input').forEach(function (input) {
                    input.disabled = true;
                    input.required = false;
                    input.value = '';
                });
                addressWrap.style.display = 'none';
                return;
            }

            addressWrap.style.display = '';
            setAddressInputsEnabled(true);
            if (regionUpdater) {
                regionUpdater.refreshAddressFields(true);
            }
        }

        if (config.offerAddress) {
            if (config.deliveryBothMode) {
                form.querySelectorAll('input[name="venbhas_giftcard[delivery_type]"]').forEach(function (radio) {
                    radio.addEventListener('change', function () {
                        setGiftcardAddressVisible(radio.value === config.physicalDeliveryValue);
                    });
                });
            }
            setGiftcardAddressVisible(isAddressActive());
        }
    }

    function initAll() {
        document.querySelectorAll('[data-venbhas-giftcard-fields]:not([data-venbhas-giftcard-initialized])')
            .forEach(function (fieldset) {
                fieldset.setAttribute('data-venbhas-giftcard-initialized', '1');
                initFieldset(fieldset);
            });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initAll);
    } else {
        initAll();
    }
})();
