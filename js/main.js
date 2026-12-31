(() => {
  const config = globalThis.SITE_CONFIG;
  const digits = (value) => value.replaceAll(/[^\dx]/g, '');
  const phone = digits(config.phone);
  const zalo = digits(config.zalo || config.phone);
  // Chủ trang có thể để lại dấu cách khi xóa link trong config.
  const sheetUrl = config.sheetUrl.trim();
  const isPhoneReady = /^\d{8,11}$/.test(phone);
  const isZaloReady = /^\d{8,20}$/.test(zalo);
  const zaloUrl = `https://zalo.me/${zalo}`;

  // Bỏ dấu để gõ "dieu hoa" vẫn tìm ra "điều hòa".
  const normalize = (text) => text
    .toLowerCase()
    .normalize('NFD')
    .replaceAll(/[\u0300-\u036f]/g, '')
    .replaceAll('đ', 'd')
    .trim();

  const fillContacts = (root) => {
    for (const node of root.querySelectorAll('[data-phone]')) {
      node.textContent = config.phone;
    }
    if (isPhoneReady) {
      for (const link of root.querySelectorAll('a[data-tel]')) {
        link.href = `tel:${phone}`;
      }
    }
    if (isZaloReady) {
      for (const link of root.querySelectorAll('a[data-zalo]')) {
        link.href = zaloUrl;
        link.target = '_blank';
        link.rel = 'noopener';
      }
    }
  };

  const fillBusinessInfo = () => {
    for (const node of document.querySelectorAll('[data-info]')) {
      const value = config[node.dataset.info];
      node.hidden = !value;
      node.querySelector('span').textContent = value;
    }
  };

  const fillPrices = (root) => {
    for (const node of root.querySelectorAll('[data-price]')) {
      const value = config.prices[node.dataset.price];
      node.textContent = value ? `${node.dataset.label ?? 'Từ'} ${value}` : 'Báo giá sau khi kiểm tra';
    }
  };

  // Thêm giá vào dữ liệu dịch vụ có sẵn trên trang cho Google, để giá chỉ phải sửa ở config.
  const addOfferSchema = () => {
    const value = config.prices[document.querySelector('[data-service]')?.dataset.service];
    if (!value) {
      return;
    }
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Service',
      '@id': `${document.querySelector('link[rel="canonical"]').href}#service`,
      offers: {
        '@type': 'Offer',
        priceSpecification: {
          '@type': 'PriceSpecification',
          minPrice: Number(value.replaceAll(/\D/g, '')),
          priceCurrency: 'VND',
        },
      },
    });
    document.head.append(script);
  };

  const addBusinessSchema = () => {
    if (!isPhoneReady) {
      return;
    }
    const canonical = document.querySelector('link[rel="canonical"]');
    const home = canonical ? new URL('./', canonical.href).href : new URL('./', location.href).href;
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      '@id': `${home}#business`,
      name: config.name,
      url: home,
      image: `${home}og-image.jpg`,
      telephone: phone,
      ...(config.address && { address: config.address }),
      ...(config.area && { areaServed: config.area }),
      ...(isZaloReady && { sameAs: [zaloUrl] }),
    };
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(schema);
    document.head.append(script);
  };

  const icon = (name, path) => `<svg class="icon icon--${name}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${path}"/></svg>`;
  const PHONE_ICON = icon('phone', 'M6.6 10.8a15 15 0 0 0 6.600 6.600l2.200-2.200a1 1 0 0 1 1-.25 11.400 11.400 0 0 0 3.600.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.500a1 1 0 0 1 1 1c0 1.250.2 2.450.57 3.570a1 1 0 0 1-.25 1.020z');
  const CHAT_ICON = icon('chat', 'M12 3C6.500 3 2 6.700 2 11.300c0 2.600 1.500 5 3.800 6.500L5 21l4-1.900c1 .2 2 .4 3 .4 5.500 0 10-3.700 10-8.200S17.500 3 12 3z');
  const CALENDAR_ICON = icon('calendar', 'M7 2v2H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2zM5 10h14v9H5z');

  // Slider đầu trang chủ. Thanh tiến trình CSS chạy hết thì sang ảnh kế,
  // nên máy bật giảm chuyển động sẽ không tự chạy.
  class HeroSlider extends HTMLElement {
    connectedCallback() {
      this.splash = this.closest('.splash');
      this.photos = [...this.splash.querySelectorAll('.slide__photo')];
      this.texts = [...this.splash.querySelectorAll('.slide__text')];
      this.buttons = [...this.querySelectorAll('[data-slide]')];
      this.pause = this.querySelector('[data-pause]');
      this.current = 0;
      this.addEventListener('animationend', () => this.move(1));
      this.addEventListener('click', (event) => {
        const button = event.target.closest('[data-slide]');
        if (button) {
          this.stop();
          this.move(Number(button.dataset.slide) - this.current);
        }
        if (event.target.closest('[data-pause]')) {
          this.toggle();
        }
      });
      this.listenSwipe();
      this.watchHeader();
    }

    // Header trong suốt khi nằm trên ảnh, đổi nền trắng trước khi chữ trôi xuống dưới nó.
    watchHeader() {
      const header = document.querySelector('.header--over');
      new IntersectionObserver(([entry]) => {
        header.classList.toggle('is-solid', !entry.isIntersecting);
      }, { rootMargin: '-70px 0px 0px' }).observe(this.splash.querySelector('h1'));
    }

    listenSwipe() {
      let start = null;
      this.splash.addEventListener('touchstart', (event) => {
        start = event.touches[0];
      }, { passive: true });
      this.splash.addEventListener('touchend', (event) => {
        const end = event.changedTouches[0];
        const x = end.clientX - start.clientX;
        const y = end.clientY - start.clientY;
        if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y) * 1.5) {
          this.stop();
          this.move(x < 0 ? 1 : -1);
        }
      }, { passive: true });
    }

    stop() {
      this.classList.add('is-paused');
      this.pause.setAttribute('aria-label', 'Tự chuyển ảnh');
    }

    toggle() {
      const isPaused = this.classList.toggle('is-paused');
      this.pause.setAttribute('aria-label', isPaused ? 'Tự chuyển ảnh' : 'Dừng tự chuyển ảnh');
    }

    move(step) {
      if (step === 0) {
        return;
      }
      const previous = this.current;
      this.current = (previous + step + this.photos.length) % this.photos.length;
      this.splash.classList.add('has-moved');
      this.splash.classList.toggle('is-back', step < 0);
      this.photos.forEach((photo, index) => {
        photo.classList.toggle('is-active', index === this.current);
        photo.classList.toggle('is-leaving', index === previous);
      });
      this.texts.forEach((text, index) => text.classList.toggle('is-active', index === this.current));
      this.buttons.forEach((button, index) => button.setAttribute('aria-current', String(index === this.current)));
    }
  }

  class ContactBar extends HTMLElement {
    connectedCallback() {
      this.innerHTML = `
        <a class="btn btn--zalo" data-zalo href="lien-he.html">${CHAT_ICON}Chat Zalo</a>
        <a class="btn btn--line" data-tel href="lien-he.html">${PHONE_ICON}Gọi thợ</a>
        <button class="btn" type="button" data-booking>${CALENDAR_ICON}Đặt lịch</button>`;
      fillContacts(this);
      this.hideWhile('.splash .actions', 'is-covered');
      this.hideWhile('.splash .actions, .page-hero .actions', 'is-doubled');
    }

    hideWhile(selector, className) {
      const target = document.querySelector(selector);
      if (target) {
        new IntersectionObserver(([entry]) => {
          this.classList.toggle(className, entry.isIntersecting);
        }).observe(target);
      }
    }
  }

  // Đầu số di động Việt Nam đang dùng.
  const VN_MOBILE = /^0(?:3[2-9]|5[25689]|7[06-9]|8[1-9]|9\d)\d{7}$/;

  // Đưa +84 912..., 84912..., 0912.345.678 về cùng dạng 0912345678.
  const toLocalPhone = (value) => value
    .replaceAll(/[\s.()+-]/g, '')
    .replace(/^(?:00)?840?/, '0');

  const DEVICE_SERVICE = {
    'Điều hòa': 'sua-dieu-hoa',
    'Tủ lạnh': 'sua-tu-lanh',
    'Máy giặt': 'sua-may-giat',
  };

  class BookingForm extends HTMLElement {
    connectedCallback() {
      if (this.form) {
        return;
      }
      this.innerHTML = `
        <form class="form" novalidate>
          <label>Số điện thoại
            <input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="0912 345 678" required>
            <span class="form__error" data-error="phone" hidden></span>
          </label>
          <label>Địa chỉ
            <input name="address" autocomplete="street-address" placeholder="Số nhà, đường, phường" required>
            <span class="form__error" data-error="address" hidden></span>
          </label>
          <label>Họ và tên (không bắt buộc)
            <input name="name" autocomplete="name">
          </label>
          <label>Thiết bị
            <select name="device">
              <option>Điều hòa</option>
              <option>Tủ lạnh</option>
              <option>Máy giặt</option>
            </select>
            <span class="form__price"><span data-price="sua-dieu-hoa" data-label="Giá từ"></span> (chưa gồm linh kiện phải thay)</span>
          </label>
          <label>Máy bị gì?
            <textarea name="note" rows="3" placeholder="Ví dụ: bật 18 độ vẫn không mát"></textarea>
          </label>
          <label class="consent">
            <input name="invoice" type="checkbox">
            <span>Tôi cần xuất hóa đơn</span>
          </label>
          <label class="consent">
            <input name="consent" type="checkbox" required>
            <span>Tôi đồng ý cho Điện lạnh 24/7 dùng thông tin trên và chuyển cho thợ sửa chữa độc lập nhận việc, để liên hệ, sửa chữa và bảo hành, theo <a href="chinh-sach-bao-mat.html" target="_blank">Chính sách bảo mật</a>.</span>
            <span class="form__error" data-error="consent" hidden></span>
          </label>
          <input name="trap" hidden tabindex="-1" autocomplete="off">
          <button class="btn" type="submit">Gửi yêu cầu</button>
        </form>
        <div class="form" data-result hidden>
          <p data-status role="status"></p>
          <textarea rows="10" readonly aria-label="Nội dung yêu cầu"></textarea>
          <div class="actions">
            <a class="btn btn--zalo" data-zalo href="lien-he.html">Chat Zalo</a>
            <a class="btn btn--line" data-tel href="lien-he.html">Gọi thợ</a>
            <button class="btn btn--line" type="button" data-back>Quay lại form</button>
          </div>
        </div>`;
      this.form = this.querySelector('form');
      this.result = this.querySelector('[data-result]');
      this.button = this.querySelector('[type="submit"]');
      fillContacts(this);
      this.showPrice();
      this.form.elements.device.addEventListener('change', () => this.showPrice());
      this.form.addEventListener('submit', (event) => this.submit(event));
      this.form.addEventListener('input', ({ target }) => {
        if (target.getAttribute('aria-invalid') === 'true') {
          this.showError(target.name, '');
        }
      });
      this.querySelector('[data-back]').addEventListener('click', () => this.toggleResult(false));
    }

    showPrice() {
      this.querySelector('[data-price]').dataset.price = DEVICE_SERVICE[this.form.elements.device.value];
      fillPrices(this);
    }

    prefill(device, note) {
      this.toggleResult(false);
      if (device) {
        this.form.elements.device.value = device;
        this.showPrice();
      }
      if (note) {
        this.form.elements.note.value = note;
      }
    }

    toggleResult(isDone) {
      this.form.hidden = isDone;
      this.result.hidden = !isDone;
    }

    showError(name, message) {
      this.form.elements[name].setAttribute('aria-invalid', String(message !== ''));
      const error = this.querySelector(`[data-error="${name}"]`);
      error.textContent = message;
      error.hidden = message === '';
    }

    validate() {
      const { phone: tel, address, consent } = this.form.elements;
      const errors = {
        phone: '',
        address: '',
        consent: '',
      };
      if (tel.value.trim() === '') {
        errors.phone = 'Bạn chưa nhập số điện thoại.';
      } else if (!VN_MOBILE.test(toLocalPhone(tel.value))) {
        errors.phone = 'Số di động chưa đúng. Ví dụ: 0912 345 678.';
      }
      if (address.value.trim().length < 5) {
        errors.address = 'Bạn ghi địa chỉ để thợ biết đường đến.';
      }
      if (!consent.checked) {
        errors.consent = 'Bạn cần đồng ý để chúng tôi chuyển thông tin cho thợ.';
      }
      for (const [name, message] of Object.entries(errors)) {
        this.showError(name, message);
      }
      const firstInvalid = Object.keys(errors).find((name) => errors[name] !== '');
      if (firstInvalid) {
        this.form.elements[firstInvalid].focus();
      }
      return !firstInvalid;
    }

    composeText(data) {
      return [
        'Yêu cầu sửa chữa',
        `SĐT: ${data.get('phone')}`,
        `Tên: ${data.get('name').trim() || 'chưa ghi'}`,
        `Địa chỉ: ${data.get('address').trim()}`,
        `Thiết bị: ${data.get('device')}`,
        `Tình trạng: ${data.get('note').trim() || 'chưa ghi'}`,
        `Xuất hóa đơn: ${data.has('invoice') ? 'có' : 'không'}`,
        // Dòng này là bằng chứng đồng ý, được lưu lại trong tin nhắn Zalo.
        `Tôi đồng ý cho Điện lạnh 24/7 dùng và chuyển thông tin này cho thợ nhận việc để liên hệ, sửa chữa và bảo hành (${new Date().toLocaleString('vi-VN')}).`,
      ].join('\n');
    }

    async sendToSheet(data) {
      try {
        // URLSearchParams giữ request ở dạng đơn giản, vì Apps Script không trả lời CORS preflight.
        const response = await fetch(sheetUrl, {
          method: 'POST',
          body: new URLSearchParams(data),
          signal: AbortSignal.timeout(20000),
        });
        const result = await response.json();
        return result.ok === true;
      } catch {
        return false;
      }
    }

    // Zalo không nhận tin nhắn soạn sẵn qua link nên phải chép vào clipboard cho khách dán.
    async showZaloText(status, data) {
      const text = this.composeText(data);
      let guide = 'Nội dung đã được chép, bạn mở Zalo, dán vào khung chat rồi gửi.';
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        guide = 'Bạn chép nội dung dưới đây, mở Zalo rồi dán vào khung chat để gửi.';
      }
      this.showResult(`${status}${guide}`, text);
    }

    showResult(status, text) {
      const message = this.result.querySelector('textarea');
      message.value = text;
      message.hidden = text === '';
      this.querySelector('[data-status]').textContent = status;
      this.toggleResult(true);
    }

    async submit(event) {
      event.preventDefault();
      if (this.button.disabled || !this.validate()) {
        return;
      }
      const data = new FormData(this.form);
      data.set('phone', toLocalPhone(data.get('phone')));
      if (!sheetUrl) {
        this.showZaloText('', data);
        return;
      }
      this.button.disabled = true;
      this.button.textContent = 'Đang gửi…';
      const isSent = await this.sendToSheet(data);
      this.button.disabled = false;
      this.button.textContent = 'Gửi yêu cầu';
      if (isSent) {
        this.form.reset();
        this.showPrice();
        this.showResult(`Đã nhận yêu cầu. Chúng tôi sẽ gọi lại số ${data.get('phone')}. Nếu cần gấp, bạn gọi thợ ngay.`, '');
        return;
      }
      this.showZaloText('Chưa gửi được yêu cầu. Bạn có thể gọi thợ hoặc gửi qua Zalo. ', data);
    }
  }

  const createDialog = (title, className, content) => {
    const dialog = document.createElement('dialog');
    dialog.className = className;
    dialog.setAttribute('aria-label', title);
    dialog.innerHTML = `
      <div class="dialog__head">
        <h2>${title}</h2>
        <button class="icon-btn" type="button" data-close>Đóng</button>
      </div>
      ${content}`;
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog || event.target.closest('[data-close]')) {
        dialog.close();
      }
    });
    return dialog;
  };

  class BookingDialog extends HTMLElement {
    connectedCallback() {
      this.dialog = createDialog('Đặt lịch sửa chữa', '', '<booking-form></booking-form>');
      this.append(this.dialog);
      document.addEventListener('click', (event) => {
        const trigger = event.target.closest('[data-booking]');
        if (trigger) {
          this.dialog.querySelector('booking-form').prefill(trigger.dataset.device, trigger.dataset.note);
          this.dialog.showModal();
        }
      });
    }
  }

  class SiteSearch extends HTMLElement {
    connectedCallback() {
      this.items = globalThis.SEARCH_INDEX.map(([url, title, text, keywords]) => ({
        url,
        title,
        text,
        titleKey: normalize(title),
        key: normalize(`${title} ${text} ${keywords}`),
      }));
      this.dialog = createDialog('Tìm kiếm', 'dialog--search', `
        <form role="search">
          <input type="search" autocomplete="off" aria-label="Từ khóa" placeholder="Ví dụ: tủ lạnh chảy nước">
        </form>
        <ul class="results"></ul>
        <div class="empty" hidden>
          <p>Không có kết quả phù hợp. Hãy thử từ ngắn hơn, hoặc mô tả tình trạng máy cho thợ.</p>
          <button class="btn" type="button" data-booking data-close style="margin-top:12px">Mô tả cho thợ</button>
        </div>`);
      this.append(this.dialog);
      this.input = this.dialog.querySelector('input');
      this.list = this.dialog.querySelector('.results');
      this.input.addEventListener('input', () => this.render());
      this.dialog.querySelector('form').addEventListener('submit', (event) => {
        event.preventDefault();
        this.list.querySelector('a')?.click();
      });
      this.list.addEventListener('click', () => this.dialog.close());
      document.addEventListener('click', (event) => {
        if (event.target.closest('[data-search]')) {
          this.open();
        }
      });
      document.addEventListener('keydown', (event) => {
        const isTyping = event.target.closest?.('input, textarea, select');
        const isShortcut = event.key === '/' || (event.key === 'k' && (event.ctrlKey || event.metaKey));
        if (isShortcut && !isTyping && !document.querySelector('dialog[open]')) {
          event.preventDefault();
          this.open();
        }
      });
    }

    open() {
      this.input.value = '';
      this.render();
      this.dialog.showModal();
      this.input.focus();
    }

    find(query) {
      const terms = query.split(/\s+/);
      const matches = this.items.filter((item) => terms.every((term) => item.key.includes(term)));
      const score = (item) => Number(item.titleKey.includes(query));
      return matches.sort((a, b) => score(b) - score(a)).slice(0, 12);
    }

    render() {
      const query = normalize(this.input.value);
      const found = query ? this.find(query) : this.items.slice(0, 6);
      this.list.replaceChildren(...found.map((item) => {
        const row = document.createElement('li');
        const link = document.createElement('a');
        const title = document.createElement('b');
        const text = document.createElement('span');
        link.href = item.url;
        title.textContent = item.title;
        text.textContent = item.text;
        link.append(title, text);
        row.append(link);
        return row;
      }));
      this.dialog.querySelector('.empty').hidden = found.length > 0;
    }
  }

  class FaultTabs extends HTMLElement {
    connectedCallback() {
      const tabs = [...this.querySelectorAll('[data-tab]')];
      const panels = [...this.querySelectorAll('[data-panel]')];
      this.addEventListener('click', (event) => {
        const picked = event.target.closest('[data-tab]');
        if (!picked) {
          return;
        }
        for (const tab of tabs) {
          tab.setAttribute('aria-pressed', String(tab === picked));
        }
        for (const panel of panels) {
          panel.hidden = panel.dataset.panel !== picked.dataset.tab;
        }
      });
    }
  }

  class CodeLookup extends HTMLElement {
    connectedCallback() {
      this.input = this.querySelector('input');
      this.groups = [...this.querySelectorAll('.code-group')].map((element) => ({
        element,
        rows: [...element.querySelectorAll('tbody tr')].map((row) => ({
          row,
          key: normalize(`${element.dataset.brand} ${row.textContent}`),
        })),
      }));
      this.input.value = new URLSearchParams(location.search).get('q') ?? '';
      this.input.addEventListener('input', () => this.filter());
      this.querySelector('form').addEventListener('submit', (event) => event.preventDefault());
      this.filter();
    }

    filter() {
      const terms = normalize(this.input.value).split(/\s+/);
      let total = 0;
      for (const { element, rows } of this.groups) {
        let visible = 0;
        for (const { row, key } of rows) {
          const isMatch = terms.every((term) => key.includes(term));
          row.hidden = !isMatch;
          visible += Number(isMatch);
        }
        element.hidden = visible === 0;
        total += visible;
      }
      this.querySelector('[data-empty]').hidden = total > 0;
    }
  }

  const setupMenu = () => {
    const button = document.querySelector('.menu-btn');
    const nav = document.querySelector('.nav');
    const toggle = (isOpen) => {
      nav.classList.toggle('is-open', isOpen);
      button.setAttribute('aria-expanded', String(isOpen));
    };
    button.addEventListener('click', () => toggle(!nav.classList.contains('is-open')));
    nav.addEventListener('click', () => toggle(false));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        toggle(false);
      }
    });
  };

  fillContacts(document);
  fillBusinessInfo();
  addBusinessSchema();
  fillPrices(document);
  addOfferSchema();
  setupMenu();
  customElements.define('hero-slider', HeroSlider);
  customElements.define('contact-bar', ContactBar);
  customElements.define('booking-form', BookingForm);
  customElements.define('booking-dialog', BookingDialog);
  customElements.define('site-search', SiteSearch);
  customElements.define('fault-tabs', FaultTabs);
  customElements.define('code-lookup', CodeLookup);
})();
