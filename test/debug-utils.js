// Debug Utilities for Chrome Extension Testing
// Add this to any module for enhanced debugging

class DebugLogger {
  constructor(moduleName) {
    this.moduleName = moduleName;
    this.isDebugMode = true; // Set to false in production
  }

  log(message, data = null) {
    if (!this.isDebugMode) return;
    
    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [${this.moduleName}]`;
    
    if (data) {
      console.log(`${prefix} ${message}`, data);
    } else {
      console.log(`${prefix} ${message}`);
    }
  }

  error(message, error = null) {
    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [${this.moduleName}] ERROR:`;
    
    if (error) {
      console.error(`${prefix} ${message}`, error);
    } else {
      console.error(`${prefix} ${message}`);
    }
  }

  warn(message, data = null) {
    if (!this.isDebugMode) return;
    
    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [${this.moduleName}] WARN:`;
    
    if (data) {
      console.warn(`${prefix} ${message}`, data);
    } else {
      console.warn(`${prefix} ${message}`);
    }
  }
}

// Performance monitoring
class PerformanceMonitor {
  constructor() {
    this.timers = new Map();
  }

  start(label) {
    this.timers.set(label, performance.now());
  }

  end(label) {
    const startTime = this.timers.get(label);
    if (startTime) {
      const duration = performance.now() - startTime;
      console.log(`⏱️ ${label}: ${duration.toFixed(2)}ms`);
      this.timers.delete(label);
      return duration;
    }
    return null;
  }
}

// API Response validator
class APIValidator {
  static validateGeminiResponse(response) {
    const required = ['candidates'];
    const missing = required.filter(field => !response[field]);
    
    if (missing.length > 0) {
      throw new Error(`Missing required fields in Gemini response: ${missing.join(', ')}`);
    }
    
    return true;
  }

  static validateNotionResponse(response) {
    if (response.object === 'error') {
      throw new Error(`Notion API error: ${response.message}`);
    }
    
    return true;
  }

  static validateProblemData(data) {
    const required = ['title', 'url'];
    const missing = required.filter(field => !data[field]);
    
    if (missing.length > 0) {
      throw new Error(`Missing required problem data: ${missing.join(', ')}`);
    }
    
    return true;
  }
}

// Export for use in modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { DebugLogger, PerformanceMonitor, APIValidator };
} else {
  window.DebugUtils = { DebugLogger, PerformanceMonitor, APIValidator };
}
