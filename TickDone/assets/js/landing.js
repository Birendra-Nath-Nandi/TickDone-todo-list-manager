/**
 * Marketing pages (index.html and about.html): sticky header, scroll reveal
 * and the subtle 3D parallax on the hero mock-up.
 */
(function () {
    'use strict';

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    document.addEventListener('DOMContentLoaded', function () {
        setupHeader();
        setupScrollReveal();
        setupParallax();
    });

    function setupHeader() {
        const header = document.getElementById('header');

        if (!header) {
            return;
        }

        function update() {
            header.classList.toggle('scrolled', window.scrollY > 20);
        }

        update();
        window.addEventListener('scroll', update, { passive: true });
    }

    function setupScrollReveal() {
        const elements = Array.from(document.querySelectorAll('.animate-on-scroll'));

        if (elements.length === 0) {
            return;
        }

        if (prefersReducedMotion || !('IntersectionObserver' in window)) {
            elements.forEach(function (element) {
                element.classList.add('is-visible');
            });
            return;
        }

        const observer = new IntersectionObserver(
            function (entries) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('is-visible');
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
        );

        elements.forEach(function (element) {
            observer.observe(element);
        });
    }

    function setupParallax() {
        const hero = document.getElementById('hero-graphic');
        const showcase = document.getElementById('showcase-graphic');

        if ((!hero && !showcase) || prefersReducedMotion || window.matchMedia('(pointer: coarse)').matches) {
            return;
        }

        let frame = 0;
        let pointerX = 0;
        let pointerY = 0;

        function render() {
            frame = 0;

            const rotateX = (pointerY / window.innerHeight - 0.5) * -20;
            const rotateY = (pointerX / window.innerWidth - 0.5) * 20;

            if (hero) {
                hero.style.transform =
                    'rotateX(' + (10 + rotateX).toFixed(2) + 'deg) rotateY(' + (-15 + rotateY).toFixed(2) + 'deg)';
            }

            if (showcase) {
                showcase.style.transform =
                    'rotateX(' + (5 + rotateX * 0.5).toFixed(2) + 'deg) rotateY(' + (15 + rotateY * 0.8).toFixed(2) + 'deg)';
            }
        }

        document.body.addEventListener(
            'mousemove',
            function (event) {
                pointerX = event.clientX;
                pointerY = event.clientY;

                if (frame === 0) {
                    frame = window.requestAnimationFrame(render);
                }
            },
            { passive: true }
        );
    }
})();
