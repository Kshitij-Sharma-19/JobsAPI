const fs = require('fs');
const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');

puppeteer.use(StealthPlugin());
const openReviewBrowsers = new Set();

const DEFAULT_CANDIDATE = {
  name: 'Kshitij Sharma',
  email: 'kshitijsharma856@gmail.com',
  phone: '+91-8652187950',
  location: 'Mumbai',
};


function buildDefaultCoverLetter(job, candidate) {
  return (
    `Dear Hiring Team at ${job.company || 'your organization'},\n\n` +
    `I am ${candidate.name}, based in ${candidate.location}, applying for the ${job.jobTitle || 'Software Developer'} position. ` +
    `With hands-on experience in Java, Spring Boot, Microservices, Angular, React.js, MySQL, Docker, Kubernetes, and AWS, ` +
    `I am eager to contribute to your engineering team.\n\n` +
    `Thank you for your time and consideration.\n` +
    `Best regards,\n${candidate.name}\n${candidate.phone}\n${candidate.email}`
  );
}

/**
 * Finds the best matching input/textarea for a set of keyword patterns
 * by checking name, id, placeholder, aria-label, and associated <label>.
 */
async function fillMatchingField(page, fieldConfig, value) {
  if (!value) return false;

  const targetSelector = await page.evaluate((cfg) => {
   const isVisible = (el) => {
      if (!el || el.disabled || el.readOnly) return false;
      if (
        el.id?.includes('recaptcha') ||
        el.name?.includes('recaptcha') ||
        el.name?.includes('h-captcha')
      ) {
        return false;
      }
      const style = window.getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      return (
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        parseFloat(style.opacity) > 0 &&
        rect.width > 0 &&
        rect.height > 0
      );
    };
    const getFieldText = (el) => {
      const id = el.id || '';
      const label = id
        ? document.querySelector(`label[for="${CSS.escape(id)}"]`)
        : el.closest('label');
      return [
        el.name,
        el.id,
        el.placeholder,
        el.getAttribute('aria-label'),
        el.getAttribute('autocomplete'),
        label ? label.innerText : '',
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
    };

    const elements = Array.from(document.querySelectorAll(cfg.selector)).filter(
      isVisible
    );

    for (const el of elements) {
      const text = getFieldText(el);
      const matchesInclude = cfg.include.some((kw) => text.includes(kw));
      const matchesExclude = (cfg.exclude || []).some((kw) =>
        text.includes(kw)
      );

      if (matchesInclude && !matchesExclude) {
        // Assign a temporary attribute so Puppeteer can target it cleanly
        const marker = `agent-${cfg.key}`;
        el.setAttribute('data-apply-agent', marker);
        return `[data-apply-agent="${marker}"]`;
      }
    }

    return null;
  }, fieldConfig);

  if (!targetSelector) return false;

  const handle = await page.$(targetSelector);
  if (!handle) return false;

  const clicked = await safeClick(page, handle, { clickCount: 3 });
  if (!clicked) return false;

  await page.keyboard.press('Backspace');
  await handle.type(value, { delay: 15 });
  return true;
}
async function safeClick(page, selectorOrHandle, clickOptions = {}) {
  const handle =
    typeof selectorOrHandle === 'string'
      ? await page.$(selectorOrHandle)
      : selectorOrHandle;

  if (!handle) return false;

  // Scroll into view and verify it actually has visible dimensions
  const isClickable = await page.evaluate((el) => {
    if (!el || !el.isConnected) return false;
    el.scrollIntoView({ block: 'center', inline: 'center' });
    const style = window.getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    return (
      style.display !== 'none' &&
      style.visibility !== 'hidden' &&
      parseFloat(style.opacity) > 0 &&
      rect.width > 0 &&
      rect.height > 0
    );
  }, handle);

  if (!isClickable) return false;

  try {
    await handle.click(clickOptions);
    return true;
  } catch {
    return false;
  }
}

async function detectBlocker(page) {
  return page.evaluate(() => {
    const bodyText = (document.body?.innerText || '').toLowerCase();
    const html = document.documentElement.innerHTML.toLowerCase();

    const hasCaptcha =
      Boolean(
        document.querySelector(
          'iframe[src*="recaptcha"], iframe[src*="hcaptcha"], .g-recaptcha, .h-captcha, .cf-turnstile, [data-sitekey]'
        )
      ) ||
      html.includes('verify you are human') ||
      bodyText.includes('checking your browser');

    if (hasCaptcha) return 'CAPTCHA or anti-bot challenge detected';

    const url = window.location.href.toLowerCase();
    const hasPasswordInput = Boolean(
      document.querySelector('input[type="password"]')
    );
    if (
      hasPasswordInput &&
      (url.includes('login') ||
        url.includes('signin') ||
        bodyText.includes('sign in to apply'))
    ) {
      return 'Login wall detected';
    }

    return null;
  });
}

/**
 * Attempts to auto-fill and submit a job application form.
 * @param {Object} job - { applyUrl, jobTitle, company }
 * @param {Object} candidateProfile - { name, email, phone, location, coverLetter?, resumePath? }
 * @param {Object} options - { semiAuto?: boolean, timeoutMs?: number }
 * @returns {Promise<{ success: boolean, message: string }>}
 */
async function applyToJob(job, candidateProfile = {}, options = {}) {
  const { applyUrl, jobTitle = 'Software Developer', company = '' } = job || {};
  const { semiAuto = false, timeoutMs = 30000 } = options;

  if (!applyUrl || !/^https?:\/\//i.test(applyUrl)) {
    return { success: false, message: 'Invalid or missing applyUrl.' };
  }

  const candidate = { ...DEFAULT_CANDIDATE, ...candidateProfile };
  const coverLetter =
    candidate.coverLetter || buildDefaultCoverLetter(job, candidate);

  const nameParts = candidate.name.trim().split(/\s+/);
  const firstName = nameParts[0] || candidate.name;
  const lastName = nameParts.slice(1).join(' ') || firstName;

  let browser;
  let leaveOpenForReview = false;

  try {
    browser = await puppeteer.launch({
      headless: semiAuto ? false : 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-blink-features=AutomationControlled',
      ],
      defaultViewport: { width: 1366, height: 850 },
    });

    const page = await browser.newPage();
    page.setDefaultTimeout(timeoutMs);

    await page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
    );

    await page.goto(applyUrl, {
      waitUntil: 'domcontentloaded',
      timeout: timeoutMs,
    });

    // Give SPA frameworks (React/Angular) a moment to render forms
    await new Promise((r) => setTimeout(r, 2000));

    const blocker = await detectBlocker(page);
    if (blocker) {
      return {
        success: false,
        message: `${blocker} at ${applyUrl}. Please apply manually.`,
      };
    }

    const filledFields = [];

    // Try full name first; fall back to first + last name
    const filledFullName = await fillMatchingField(
      page,
      {
        key: 'fullname',
        selector: 'input[type="text"], input:not([type])',
        include: ['full name', 'fullname', 'full_name', 'your name', 'candidate name', 'name'],
        exclude: ['first', 'last', 'company', 'user', 'middle'],
      },
      candidate.name
    );

    if (filledFullName) {
      filledFields.push('name');
    } else {
      const filledFirst = await fillMatchingField(
        page,
        {
          key: 'firstname',
          selector: 'input[type="text"], input:not([type])',
          include: ['first name', 'firstname', 'first_name', 'fname', 'given'],
        },
        firstName
      );
      const filledLast = await fillMatchingField(
        page,
        {
          key: 'lastname',
          selector: 'input[type="text"], input:not([type])',
          include: ['last name', 'lastname', 'last_name', 'lname', 'surname', 'family'],
        },
        lastName
      );
      if (filledFirst || filledLast) filledFields.push('name');
    }

    if (
      await fillMatchingField(
        page,
        {
          key: 'email',
          selector: 'input[type="email"], input[type="text"], input:not([type])',
          include: ['email', 'e-mail'],
        },
        candidate.email
      )
    ) {
      filledFields.push('email');
    }

    if (
      await fillMatchingField(
        page,
        {
          key: 'phone',
          selector: 'input[type="tel"], input[type="text"], input[type="number"], input:not([type])',
          include: ['phone', 'mobile', 'contact', 'tel'],
        },
        candidate.phone
      )
    ) {
      filledFields.push('phone');
    }

    if (
      await fillMatchingField(
        page,
        {
          key: 'location',
          selector: 'input[type="text"], input:not([type])',
          include: ['location', 'city', 'address', 'current location'],
        },
        candidate.location
      )
    ) {
      filledFields.push('location');
    }

    const filledCoverLetter = await fillMatchingField(
      page,
      {
        key: 'coverletter',
        selector: 'textarea',
        include: ['cover', 'letter', 'message', 'summary', 'note', 'about', 'why', 'introduce'],
      },
      coverLetter
    );

    if (filledCoverLetter) {
      filledFields.push('coverLetter');
    } else {
      // Fallback: fill first visible, non-captcha textarea if one exists
      const fallbackSelector = await page.evaluate(() => {
        const textareas = Array.from(document.querySelectorAll('textarea'));
        for (const el of textareas) {
          if (el.disabled || el.readOnly) continue;
          if (el.id?.includes('recaptcha') || el.name?.includes('recaptcha')) continue;

          const style = window.getComputedStyle(el);
          const rect = el.getBoundingClientRect();
          const visible =
            style.display !== 'none' &&
            style.visibility !== 'hidden' &&
            parseFloat(style.opacity) > 0 &&
            rect.width > 0 &&
            rect.height > 0;

          if (visible) {
            el.setAttribute('data-apply-agent', 'fallback-textarea');
            return '[data-apply-agent="fallback-textarea"]';
          }
        }
        return null;
      });

      if (fallbackSelector) {
        const handle = await page.$(fallbackSelector);
        if (handle && (await safeClick(page, handle))) {
          await handle.type(coverLetter, { delay: 10 });
          filledFields.push('coverLetter');
        }
      }
    }

    // Optional resume upload if path is provided and exists
    if (candidate.resumePath && fs.existsSync(candidate.resumePath)) {
      const fileInput = await page.$('input[type="file"]');
      if (fileInput) {
        await fileInput.uploadFile(candidate.resumePath);
        filledFields.push('resume');
      }
    }

    if (filledFields.length === 0) {
      return {
        success: false,
        message: `No recognizable application form fields found at ${applyUrl}.`,
      };
    }

    // Semi-auto mode: pause and keep browser open for manual review & submit
    if (semiAuto) {
  leaveOpenForReview = true;
  openReviewBrowsers.add(browser);
  browser.once('disconnected', () => openReviewBrowsers.delete(browser));

  return {
    success: true,
    message: `Pre-filled [${filledFields.join(', ')}] for ${jobTitle} at ${company || applyUrl}. Browser left open for manual review and submission.`,
  };
}

    // Locate and click submit button
    const submitSelector = await page.evaluate(() => {
      const candidates = Array.from(
        document.querySelectorAll(
          'button[type="submit"], input[type="submit"], button, a[role="button"]'
        )
      );

      for (const el of candidates) {
        if (el.disabled) continue;
         const style = window.getComputedStyle(el);
        const rect = el.getBoundingClientRect();
          if (
          style.display === 'none' ||
          style.visibility === 'hidden' ||
          parseFloat(style.opacity) === 0 ||
          rect.width === 0 ||
          rect.height === 0
        ) {
          continue;
        }

        const label = (
          el.innerText ||
          el.value ||
          el.getAttribute('aria-label') ||
          ''
        )
          .trim()
          .toLowerCase();

        if (
          el.type === 'submit' ||
          /\b(submit|apply|send application|apply now)\b/.test(label)
        ) {
          el.setAttribute('data-apply-agent', 'submit-btn');
          return '[data-apply-agent="submit-btn"]';
        }
      }
      return null;
    });

    if (!submitSelector) {
      return {
        success: false,
        message: `Filled [${filledFields.join(', ')}], but could not find a Submit button at ${applyUrl}.`,
      };
    }

    const previousUrl = page.url();
    const [clicked] = await Promise.all([
      safeClick(page, submitSelector),
      page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 8000 }).catch(() => null),
    ]);

    if (!clicked) {
      return {
        success: false,
        message: `Filled [${filledFields.join(', ')}], but the Submit button was not clickable at ${applyUrl}.`,
      };
    }

    await new Promise((r) => setTimeout(r, 1500));

    const postSubmitBlocker = await detectBlocker(page);
    if (postSubmitBlocker) {
      return {
        success: false,
        message: `Filled form, but blocked after submit (${postSubmitBlocker}).`,
      };
    }

    const confirmationText = await page.evaluate(() => {
      const text = (document.body?.innerText || '').toLowerCase();
      const keywords = [
        'thank you',
        'application submitted',
        'successfully applied',
        'we have received',
        'application received',
      ];
      return keywords.find((kw) => text.includes(kw)) || null;
    });

    const urlChanged = page.url() !== previousUrl;

    if (confirmationText || urlChanged) {
      return {
        success: true,
        message: `Applied to ${jobTitle} at ${company || applyUrl} (fields: ${filledFields.join(', ')}).`,
      };
    }

    return {
      success: true,
      message: `Form submitted for ${jobTitle} at ${company || applyUrl} (fields: ${filledFields.join(', ')}), though no explicit confirmation banner was detected.`,
    };
  } catch (err) {
    return {
      success: false,
      message: `Auto-apply error for ${applyUrl}: ${err.message}`,
    };
  } finally {
    if (browser && !leaveOpenForReview) {
      await browser.close().catch(() => {});
    }
  }
}

module.exports = { applyToJob, DEFAULT_CANDIDATE };