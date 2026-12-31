(() => {
  const config = globalThis.SITE_CONFIG;
  const digits = (value) => value.replaceAll(/[^\dx]/g, '');
  const phone = digits(config.phone);
  const zalo = digits(config.zalo || config.phone);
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

  class ContactBar extends HTMLElement {
    connectedCallback() {
      this.innerHTML = `
        <a class="btn btn--zalo" data-zalo href="lien-he.html">Chat Zalo</a>
        <a class="btn btn--line" data-tel href="lien-he.html">Gọi thợ</a>
        <button class="btn" type="button" data-booking>Đặt lịch</button>`;
      fillContacts(this);
      const finder = document.querySelector('fault-finder');
      if (finder) {
        new IntersectionObserver(([entry]) => {
          this.classList.toggle('is-covered', entry.isIntersecting);
        }).observe(finder);
      }
    }
  }

  class BookingForm extends HTMLElement {
    connectedCallback() {
      if (this.form) {
        return;
      }
      this.innerHTML = `
        <form class="form" novalidate>
          <label>Họ và tên
            <input name="name" autocomplete="name" required>
          </label>
          <label>Số điện thoại
            <input name="phone" type="tel" inputmode="tel" autocomplete="tel" required>
          </label>
          <label>Địa chỉ
            <input name="address" autocomplete="street-address">
          </label>
          <label>Thiết bị
            <select name="device">
              <option>Điều hòa</option>
              <option>Tủ lạnh</option>
              <option>Máy giặt</option>
            </select>
          </label>
          <label>Máy bị gì?
            <textarea name="note" rows="3" placeholder="Ví dụ: bật 18 độ vẫn không mát"></textarea>
          </label>
          <label class="consent">
            <input name="consent" type="checkbox" required>
            <span>Tôi đồng ý cho Điện lạnh 24/7 dùng thông tin trên và chuyển cho thợ sửa chữa độc lập nhận việc, để liên hệ, sửa chữa và bảo hành, theo <a href="chinh-sach-bao-mat.html" target="_blank">Chính sách bảo mật</a>.</span>
          </label>
          <p class="form__error" role="alert" hidden></p>
          <button class="btn" type="submit">Tạo yêu cầu gửi Zalo</button>
        </form>
        <div class="form" data-result hidden>
          <p data-status role="status"></p>
          <textarea rows="10" readonly aria-label="Nội dung yêu cầu"></textarea>
          <div class="actions">
            <a class="btn btn--zalo" data-zalo href="lien-he.html">Mở Zalo để gửi</a>
            <a class="btn btn--line" data-tel href="lien-he.html">Gọi thợ</a>
            <button class="btn btn--line" type="button" data-back>Sửa lại</button>
          </div>
        </div>`;
      this.form = this.querySelector('form');
      this.result = this.querySelector('[data-result]');
      this.error = this.querySelector('.form__error');
      fillContacts(this);
      this.form.addEventListener('submit', (event) => this.submit(event));
      this.querySelector('[data-back]').addEventListener('click', () => this.toggleResult(false));
    }

    prefill(device, note) {
      this.toggleResult(false);
      if (device) {
        this.form.elements.device.value = device;
      }
      if (note) {
        this.form.elements.note.value = note;
      }
    }

    toggleResult(isDone) {
      this.form.hidden = isDone;
      this.result.hidden = !isDone;
    }

    validate() {
      const { name, phone: tel, consent } = this.form.elements;
      const isNameValid = name.value.trim() !== '';
      const isTelValid = /^(0|84)\d{9}$/.test(tel.value.replaceAll(/\D/g, ''));
      name.setAttribute('aria-invalid', String(!isNameValid));
      tel.setAttribute('aria-invalid', String(!isTelValid));
      consent.setAttribute('aria-invalid', String(!consent.checked));
      let message = '';
      if (!consent.checked) {
        message = 'Bạn cần đồng ý cho chuyển thông tin để thợ liên hệ.';
        consent.focus();
      }
      if (!isTelValid) {
        message = 'Số điện thoại cần đủ 10 số, bắt đầu bằng 0.';
        tel.focus();
      }
      if (!isNameValid) {
        message = 'Bạn chưa nhập họ và tên.';
        name.focus();
      }
      this.error.textContent = message;
      this.error.hidden = message === '';
      return message === '';
    }

    async submit(event) {
      event.preventDefault();
      if (!this.validate()) {
        return;
      }
      const data = new FormData(this.form);
      const text = [
        'Yêu cầu sửa chữa',
        `Tên: ${data.get('name').trim()}`,
        `SĐT: ${data.get('phone').trim()}`,
        `Địa chỉ: ${data.get('address').trim() || 'chưa ghi'}`,
        `Thiết bị: ${data.get('device')}`,
        `Tình trạng: ${data.get('note').trim() || 'chưa ghi'}`,
        // Dòng này là bằng chứng đồng ý, được lưu lại trong tin nhắn Zalo.
        `Tôi đồng ý cho Điện lạnh 24/7 dùng và chuyển thông tin này cho thợ nhận việc để liên hệ, sửa chữa và bảo hành (${new Date().toLocaleString('vi-VN')}).`,
      ].join('\n');
      this.result.querySelector('textarea').value = text;
      // Zalo không nhận tin nhắn soạn sẵn qua link nên phải chép vào clipboard cho khách dán.
      let status = 'Đã chép nội dung. Mở Zalo, dán vào khung chat rồi bấm gửi.';
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        status = 'Hãy chép nội dung dưới đây, mở Zalo rồi dán vào khung chat.';
      }
      if (!isZaloReady) {
        status = 'Trang chưa có số Zalo. Chủ trang cần điền số trong js/config.js.';
      }
      this.querySelector('[data-status]').textContent = status;
      this.toggleResult(true);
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
          <input type="search" autocomplete="off" aria-label="Từ khóa" placeholder="Tên lỗi, dịch vụ hoặc mã lỗi">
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

  const SEGMENTS = [
    'M4 1h12l-3 4H7z',
    'M17 3v14l-4-3V7z',
    'M17 19v14l-4-4v-7z',
    'M4 35h12l-3-4H7z',
    'M3 19v14l4-4v-7z',
    'M3 3v14l4-3V7z',
    'M5 18l2-2h6l2 2-2 2H7z',
  ];
  const DIGITS = ['012345', '12', '01346', '01236', '1256', '02356', '023456', '012', '0123456', '012356'];

  const drawDigit = (char) => {
    if (char === '.') {
      return '<i></i>';
    }
    const active = DIGITS[Number(char)];
    const paths = SEGMENTS.map((path, index) => {
      const state = active.includes(String(index)) ? 'on' : 'off';
      return `<path class="${state}" d="${path}"/>`;
    });
    return `<svg viewBox="0 0 20 36" aria-hidden="true">${paths.join('')}</svg>`;
  };

  class FaultFinder extends HTMLElement {
    connectedCallback() {
      this.symptoms = [...this.querySelectorAll('[data-symptom]')];
      this.addEventListener('click', (event) => {
        const device = event.target.closest('[data-pick]');
        const symptom = event.target.closest('[data-symptom]');
        if (device) {
          this.pickDevice(device.dataset.pick);
        }
        if (symptom) {
          event.preventDefault();
          this.pickSymptom(symptom);
        }
      });
      this.pickDevice(this.querySelector('[data-pick]').dataset.pick);
    }

    pickDevice(device) {
      for (const button of this.querySelectorAll('[data-pick]')) {
        button.setAttribute('aria-pressed', String(button.dataset.pick === device));
      }
      for (const image of document.querySelectorAll('[data-photo]')) {
        image.classList.toggle('is-off', image.dataset.photo !== device);
      }
      for (const symptom of this.symptoms) {
        symptom.hidden = symptom.dataset.of !== device;
      }
      this.pickSymptom(this.symptoms.find((symptom) => symptom.dataset.of === device));
    }

    pickSymptom(symptom) {
      const { of: device, cause, price } = symptom.dataset;
      const name = symptom.textContent.trim();
      for (const item of this.symptoms) {
        item.setAttribute('aria-current', String(item === symptom));
      }
      this.querySelector('[data-out="device"]').textContent = device;
      this.querySelector('[data-out="symptom"]').textContent = name;
      this.querySelector('[data-out="cause"]').textContent = cause;
      const output = this.querySelector('[data-out="price"]');
      output.innerHTML = [...price].map(drawDigit).join('');
      output.setAttribute('aria-label', price);
      this.querySelector('[data-out="link"]').href = symptom.getAttribute('href');
      const booking = this.querySelector('[data-booking]');
      booking.dataset.device = device;
      booking.dataset.note = name;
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
  setupMenu();
  customElements.define('contact-bar', ContactBar);
  customElements.define('booking-form', BookingForm);
  customElements.define('booking-dialog', BookingDialog);
  customElements.define('site-search', SiteSearch);
  customElements.define('fault-finder', FaultFinder);
  customElements.define('code-lookup', CodeLookup);
})();
