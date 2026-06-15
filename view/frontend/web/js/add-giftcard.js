/**
 * Venbhas Gift Card — Hyvä customer account "add gift card" dialog.
 */
(function () {
    'use strict';

    function init(config) {
        var button = document.querySelector(config.buttonSelector);
        var modal = document.querySelector(config.modalSelector);

        if (!button || !modal) {
            return;
        }

        var addLabel = config.addLabel || 'Add';
        var title = config.title || 'Add a new gift card';
        var emptyMessage = config.emptyMessage || 'Please enter a gift card code.';
        var errorMessage = config.errorMessage || 'Unable to add gift card.';

        modal.innerHTML =
            '<div class="venbhas-gc-modal-backdrop" data-venbhas-gc-close style="position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:9998;"></div>' +
            '<div class="venbhas-gc-modal-panel" role="dialog" aria-modal="true" style="position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9999;background:#fff;padding:1.25rem;min-width:min(92vw,28rem);border-radius:.5rem;box-shadow:0 10px 30px rgba(0,0,0,.2);">' +
            '<h2 style="margin:0 0 1rem;font-size:1.1rem;font-weight:600;">' + title + '</h2>' +
            '<div class="field" style="margin-bottom:1rem;">' +
            '<label class="label" for="venbhas-giftcard-code-modal"><span>' + (config.codeLabel || 'Gift card code') + '</span></label>' +
            '<div class="control"><input type="text" id="venbhas-giftcard-code-modal" class="input-text" style="width:100%;" /></div>' +
            '</div>' +
            '<div style="display:flex;justify-content:flex-end;gap:.5rem;">' +
            '<button type="button" class="action secondary" data-venbhas-gc-close>' + (config.cancelLabel || 'Cancel') + '</button>' +
            '<button type="button" class="action primary" data-venbhas-gc-submit>' + addLabel + '</button>' +
            '</div></div>';

        var modalInput = modal.querySelector('#venbhas-giftcard-code-modal');
        var submitBtn = modal.querySelector('[data-venbhas-gc-submit]');

        function closeModal() {
            modal.style.display = 'none';
            document.body.style.overflow = '';
        }

        function openModal() {
            modalInput.value = '';
            modal.style.display = 'block';
            document.body.style.overflow = 'hidden';
            modalInput.focus();
        }

        modal.addEventListener('click', function (event) {
            if (event.target.matches('[data-venbhas-gc-close]')) {
                closeModal();
            }
        });

        button.addEventListener('click', openModal);

        submitBtn.addEventListener('click', function () {
            var code = trim(modalInput.value);
            if (!code) {
                window.alert(emptyMessage);
                return;
            }

            var body = new URLSearchParams();
            body.set('form_key', config.formKey || '');
            body.set('giftcard_code', code);

            fetch(config.postUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
                    'X-Requested-With': 'XMLHttpRequest'
                },
                body: body.toString(),
                credentials: 'same-origin'
            })
                .then(function (response) {
                    return response.json();
                })
                .then(function (result) {
                    if (result && result.success) {
                        window.location.reload();
                        return;
                    }
                    window.alert((result && result.message) ? result.message : errorMessage);
                })
                .catch(function () {
                    window.alert(errorMessage);
                });
        });
    }

    function trim(value) {
        return String(value || '').trim();
    }

    function boot() {
        var configNode = document.getElementById('venbhas-add-giftcard-config');
        if (!configNode) {
            return;
        }

        try {
            init(JSON.parse(configNode.textContent || '{}'));
        } catch (e) {
            // ignore invalid config
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
