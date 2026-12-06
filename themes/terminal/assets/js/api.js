/**
 * Coterie API Client
 * Handles communication with the Coterie membership backend
 */

const CoterieAPI = {
  baseURL: window.COTERIE_API_URL || '',

  /**
   * Fetch wrapper with error handling
   */
  async fetch(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;

    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        // Coterie's error body is { "error": "..." }; `message` kept
        // first for any endpoint that uses it. Without this fallback a
        // duplicate-signup 409 showed as an unhelpful "HTTP 409".
        const serverMessage = error.message || error.error;
        const failure = new Error(serverMessage || `HTTP ${response.status}`);
        // Callers that word their own fallback per status (the join form's
        // 409) need to tell the backend's text from the "HTTP <status>" filler.
        failure.status = response.status;
        failure.serverMessage = serverMessage;
        throw failure;
      }

      return response.json();
    } catch (err) {
      console.error(`API Error (${endpoint}):`, err);
      throw err;
    }
  },

  /**
   * Get public events
   * @param {Object} params - Query parameters
   * @param {number} params.limit - Max number of events
   * @param {string} params.type - Filter by event type slug
   * @param {string} params.from - ISO instant; lower bound of an event date range
   * @param {string} params.to - ISO instant; upper bound of an event date range
   * @returns {Promise<Array>} List of events
   */
  async getEvents({ limit, type, from, to } = {}) {
    const params = new URLSearchParams();
    if (limit) params.set('limit', limit);
    if (type) params.set('type', type);
    if (from) params.set('from', from);
    if (to) params.set('to', to);

    const query = params.toString();
    return this.fetch(`/public/events${query ? '?' + query : ''}`);
  },

  /**
   * Get public announcements
   * @param {Object} params - Query parameters
   * @param {number} params.limit - Max number of announcements
   * @param {string} params.type - Filter by announcement type slug
   * @returns {Promise<Array>} List of announcements
   */
  async getAnnouncements({ limit, type } = {}) {
    const params = new URLSearchParams();
    if (limit) params.set('limit', limit);
    if (type) params.set('type', type);

    const query = params.toString();
    return this.fetch(`/public/announcements${query ? '?' + query : ''}`);
  },

  /**
   * Get featured announcement (if any)
   * @returns {Promise<Object|null>} Featured announcement or null
   */
  async getFeaturedAnnouncement() {
    const announcements = await this.getAnnouncements({ limit: 10 });
    return announcements.find(a => a.featured) || null;
  },

  /**
   * Get active membership types (slug, name, description, fee_cents,
   * currency, billing_period) for the join form.
   * @returns {Promise<Array>} List of membership types
   */
  async getMembershipTypes() {
    return this.fetch('/public/membership-types');
  },

  /**
   * Submit membership signup
   *
   * A resolved result does NOT prove an account was created: Coterie answers a
   * signup naming an already-registered email exactly like a new one. The only
   * field to act on is `checkout_url` (present on 200 or 201 when a verified
   * applicant resumes payment). `member_id` is sent by older Coterie releases
   * only — do not read it.
   *
   * @param {Object} data - Signup form data
   * @returns {Promise<Object>} Signup result
   */
  async signup(data) {
    return this.fetch('/public/signup', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  /**
   * Get the iCal calendar feed URL
   * @returns {string} Calendar feed URL
   */
  getCalendarFeedURL() {
    return `${this.baseURL}/public/feed/calendar`;
  },

  /**
   * Get the RSS feed URL
   * @returns {string} RSS feed URL
   */
  getRSSFeedURL() {
    return `${this.baseURL}/public/feed/rss`;
  },

  /**
   * Get count of members-only announcements
   * @returns {Promise<Object>} Object with count property
   */
  async getPrivateAnnouncementCount() {
    return this.fetch('/public/announcements/private-count');
  },

  /**
   * Get count of members-only upcoming events
   * @returns {Promise<Object>} Object with count property
   */
  async getPrivateEventCount() {
    return this.fetch('/public/events/private-count');
  },

  /**
   * Health check
   * @returns {Promise<boolean>} True if API is reachable
   */
  async healthCheck() {
    try {
      await fetch(`${this.baseURL}/health`);
      return true;
    } catch {
      return false;
    }
  },
};

// Make available globally
window.CoterieAPI = CoterieAPI;
