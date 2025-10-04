import Alpine from 'alpinejs'

window.Alpine = Alpine

// Start Alpine when the page is ready.
window.addEventListener('DOMContentLoaded', () => {
  Alpine.start()
});

// Basic Store Example in Alpine.
window.addEventListener('alpine:initializing', () => {
  Alpine.store('nav', {
    isOpen: false,
    close() { return this.isOpen = false },
    open() { return this.isOpen = true },
    toggle() { return this.isOpen = !this.isOpen }
  })
});

window.addEventListener('alpine:initializing', () => {
  Alpine.data('uploadComponent', () => ({
    file: null,
    uploading: false,
    result: { success: false, message: '', data: null },
    uploadFile() {
      if (!this.file) {
        return;
      }
      this.uploading = true;
      const formData = new FormData();
      formData.append('file', this.file);
      fetch('/api/upload/excel', {
        method: 'POST',
        body: formData,
      })
      .then(response => response.json())
      .then(result => {
        this.result = result;
      })
      .catch(error => {
        this.result = {
          success: false,
          message: 'An error occurred while uploading the file.',
          data: error,
        };
      })
      .finally(() => {
        this.uploading = false;
      });
    },
    reset() {
      this.file = null;
      this.result = null; // Reset to null to show upload form again
    }
  }))
});

window.addEventListener('alpine:initializing', () => {
  Alpine.data('dashboardComponent', () => ({
    stats: null,
    uploads: [],
    loading: true,
    init() {
      this.loadStats();
      this.loadUploads();
    },
    async loadStats() {
      try {
        const response = await fetch('/api/stats/dashboard');
        const result = await response.json();
        if (result.success) {
          this.stats = result.data;
        }
      } catch (error) {
        console.error('Failed to load stats:', error);
      } finally {
        this.loading = false;
      }
    },
    async loadUploads() {
      try {
        const response = await fetch('/api/upload/list');
        const result = await response.json();
        if (result.success) {
          this.uploads = result.data.slice(0, 5); // Top 5 recent
        }
      } catch (error) {
        console.error('Failed to load uploads:', error);
      }
    },
    viewUploadDetails(ingestId) {
      // Navigate to upload details page (for now, just log)
      console.log('View upload details for:', ingestId);
      // TODO: Implement modal or navigate to details
    }
  }))
});

window.addEventListener('alpine:initializing', () => {
  Alpine.data('dataReviewComponent', () => ({
    activeTab: 'clients',
    clients: [],
    locations: [],
    products: [],
    sales: [],
    selectedClient: '',
    productSearch: '',
    selectedCategory: '',
    productCategories: [],
    selectedLocation: '',
    init() {
      this.loadClients();
      this.loadLocations();
      this.loadProducts();
      this.loadProductCategories();
    },
    setTab(tab) {
      this.activeTab = tab;
      if (tab === 'locations') this.loadLocations();
      if (tab === 'products') this.loadProducts();
      if (tab === 'sales') this.loadSales();
    },
    async loadClients() {
      try {
        const response = await fetch('/api/data/clients');
        const result = await response.json();
        if (result.success) {
          this.clients = result.data;
        }
      } catch (error) {
        console.error('Failed to load clients:', error);
      }
    },
    async loadLocations() {
      try {
        const url = this.selectedClient
          ? `/api/data/clients/${this.selectedClient}/locations`
          : '/api/data/locations';
        const response = await fetch(url);
        const result = await response.json();
        if (result.success) {
          this.locations = result.data;
        }
      } catch (error) {
        console.error('Failed to load locations:', error);
      }
    },
    async loadProducts() {
      try {
        const params = new URLSearchParams();
        if (this.productSearch) params.append('search', this.productSearch);
        if (this.selectedCategory) params.append('category', this.selectedCategory);
        const url = `/api/data/products${params.toString() ? '?' + params.toString() : ''}`;
        const response = await fetch(url);
        const result = await response.json();
        if (result.success) {
          this.products = result.data;
        }
      } catch (error) {
        console.error('Failed to load products:', error);
      }
    },
    async loadProductCategories() {
      try {
        const response = await fetch('/api/data/products?category=all');
        const result = await response.json();
        if (result.success) {
          this.productCategories = [...new Set(result.data.map(p => p.category).filter(c => c))];
        }
      } catch (error) {
        console.error('Failed to load product categories:', error);
      }
    },
    async loadSales() {
      try {
        const params = new URLSearchParams();
        if (this.selectedLocation) params.append('locationId', this.selectedLocation);
        params.append('limit', '50');
        const url = `/api/data/sales?${params.toString()}`;
        const response = await fetch(url);
        const result = await response.json();
        if (result.success) {
          this.sales = result.data;
        }
      } catch (error) {
        console.error('Failed to load sales:', error);
      }
    },
    viewClientLocations(clientId) {
      console.log('View locations for client:', clientId);
      // TODO: Show locations tab with filter
    },
    viewLocationSales(locationId) {
      console.log('View sales for location:', locationId);
      // TODO: Show sales tab with filter
    },
    viewSaleItems(saleId) {
      console.log('View items for sale:', saleId);
      // TODO: Implement modal for sale items
    }
  }))
});

window.addEventListener('alpine:initializing', () => {
  Alpine.data('analyticsComponent', () => ({
    activeTab: 'overview',
    graphStats: null,
    patterns: [],
    relationships: null,
    selectedTimeframe: '30d',
    selectedProductId: '',
    init() {
      this.loadGraphStats();
      this.loadPatterns();
    },
    setTab(tab) {
      this.activeTab = tab;
      if (tab === 'patterns') this.loadPatterns();
      if (tab === 'stats') this.loadGraphStats();
    },
    async loadGraphStats() {
      try {
        const response = await fetch('/api/graph/stats');
        const result = await response.json();
        if (result.success) {
          this.graphStats = result.data;
        }
      } catch (error) {
        console.error('Failed to load graph stats:', error);
      }
    },
    async loadPatterns() {
      try {
        const response = await fetch(`/api/graph/patterns/sales?timeframe=${this.selectedTimeframe}`);
        const result = await response.json();
        if (result.success) {
          this.patterns = result.data.patterns || [];
        }
      } catch (error) {
        console.error('Failed to load patterns:', error);
      }
    },
    async loadRelationships() {
      if (!this.selectedProductId) return;
      try {
        const response = await fetch(`/api/graph/products/${this.selectedProductId}/relationships`);
        const result = await response.json();
        if (result.success) {
          this.relationships = result.data;
        }
      } catch (error) {
        console.error('Failed to load relationships:', error);
        this.relationships = null;
      }
    }
  }))
});

window.addEventListener('alpine:initializing', () => {
  Alpine.data('processingComponent', () => ({
    activeTab: 'status',
    stats: null,
    uploads: [],
    suggestions: null,
    suggestionOffset: 0,
    init() {
      this.loadStats();
      this.loadUploads();
      this.loadSuggestions();
    },
    setTab(tab) {
      this.activeTab = tab;
      if (tab === 'status') {
        this.loadStats();
        this.loadUploads();
      }
      if (tab === 'suggestions') this.loadSuggestions();
      if (tab === 'stats') this.loadStats();
    },
    async loadStats() {
      try {
        const response = await fetch('/api/process/stats');
        const result = await response.json();
        if (result.success) {
          this.stats = result.data;
        }
      } catch (error) {
        console.error('Failed to load processing stats:', error);
      }
    },
    async loadUploads() {
      try {
        const response = await fetch('/api/upload/list?limit=20');
        const result = await response.json();
        if (result.success) {
          this.uploads = result.data;
        }
      } catch (error) {
        console.error('Failed to load uploads:', error);
      }
    },
    async loadSuggestions() {
      try {
        const response = await fetch(`/api/process/suggestions/review?limit=10&offset=${this.suggestionOffset}`);
        const result = await response.json();
        if (result.success) {
          this.suggestions = result.data;
        }
      } catch (error) {
        console.error('Failed to load suggestions:', error);
      }
    },
    loadMoreSuggestions() {
      this.suggestionOffset += 10;
      this.loadSuggestions();
    },
    async triggerProcessing(ingestId) {
      try {
        const response = await fetch(`/api/process/trigger/${ingestId}`, {
          method: 'POST'
        });
        const result = await response.json();
        if (result.success) {
          alert('Processing started successfully');
          this.loadUploads(); // Refresh the list
        } else {
          alert('Failed to start processing: ' + result.message);
        }
      } catch (error) {
        console.error('Failed to trigger processing:', error);
        alert('Error triggering processing');
      }
    },
    async checkStatus(ingestId) {
      try {
        const response = await fetch(`/api/process/status/${ingestId}`);
        const result = await response.json();
        if (result.success) {
          alert(`Status: ${result.data.status}\nProcessed: ${result.data.processed}\nNeeds Review: ${result.data.needs_review}`);
        } else {
          alert('Failed to check status: ' + result.message);
        }
      } catch (error) {
        console.error('Failed to check status:', error);
        alert('Error checking status');
      }
    },
    async reviewSuggestion(suggestionId, approved) {
      try {
        const response = await fetch(`/api/process/suggestions/${suggestionId}/review`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            approved,
            approvedBy: 'user' // TODO: Get from user session
          })
        });
        const result = await response.json();
        if (result.success) {
          alert(`Suggestion ${approved ? 'approved' : 'rejected'} successfully`);
          this.loadSuggestions(); // Refresh the list
        } else {
          alert('Failed to review suggestion: ' + result.message);
        }
      } catch (error) {
        console.error('Failed to review suggestion:', error);
        alert('Error reviewing suggestion');
      }
    },
    getStatusText(upload) {
      if (upload.processed) {
        return upload.needs_review ? 'Needs Review' : 'Completed';
      }
      return 'Pending';
    }
  }))
});

window.addEventListener('alpine:initializing', () => {
  Alpine.data('settingsComponent', () => ({
    selectedTheme: 'corporate',
    compactMode: false,
    processingTimeout: 5,
    autoApprove: false,
    emailNotifications: false,
    defaultView: 'dashboard',
    itemsPerPage: '25',
    showTooltips: true,
    environment: 'development',
    saveStatus: null,
    init() {
      this.loadSettings();
    },
    loadSettings() {
      // Load from localStorage
      const settings = JSON.parse(localStorage.getItem('appSettings') || '{}');
      this.selectedTheme = settings.selectedTheme || 'corporate';
      this.compactMode = settings.compactMode || false;
      this.processingTimeout = settings.processingTimeout || 5;
      this.autoApprove = settings.autoApprove || false;
      this.emailNotifications = settings.emailNotifications || false;
      this.defaultView = settings.defaultView || 'dashboard';
      this.itemsPerPage = settings.itemsPerPage || '25';
      this.showTooltips = settings.showTooltips !== false;
      // Apply current theme
      this.applyTheme();
    },
    saveSettings() {
      this.saveStatus = 'saving';
      const settings = {
        selectedTheme: this.selectedTheme,
        compactMode: this.compactMode,
        processingTimeout: this.processingTimeout,
        autoApprove: this.autoApprove,
        emailNotifications: this.emailNotifications,
        defaultView: this.defaultView,
        itemsPerPage: this.itemsPerPage,
        showTooltips: this.showTooltips
      };
      localStorage.setItem('appSettings', JSON.stringify(settings));
      setTimeout(() => {
        this.saveStatus = 'saved';
        setTimeout(() => this.saveStatus = null, 2000);
      }, 500);
    },
    changeTheme() {
      this.applyTheme();
      this.saveSettings();
    },
    applyTheme() {
      document.documentElement.setAttribute('data-theme', this.selectedTheme);
    },
    clearCache() {
      if (confirm('Are you sure you want to clear the application cache? This will refresh the page.')) {
        localStorage.clear();
        sessionStorage.clear();
        // Clear any cached data
        window.location.reload();
      }
    },
    resetSettings() {
      if (confirm('Are you sure you want to reset all settings to defaults?')) {
        localStorage.removeItem('appSettings');
        this.loadSettings();
        this.saveStatus = 'saved';
        setTimeout(() => this.saveStatus = null, 2000);
      }
    }
  }))
});
