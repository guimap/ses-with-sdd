/**
 * Enrichment pipes for augmenting data with external information.
 * 
 * These pipes demonstrate how to fetch data from external sources (APIs, databases, etc.)
 * and enrich the pipeline data with additional context.
 * 
 * @module pipes/enrichment
 */

import { IPipe, PipelineError } from '../interfaces';

/**
 * User data before enrichment.
 */
export interface UserForEnrichment {
  id: string;
  email: string;
  name: string;
  location?: string;
}

/**
 * Enriched user data with external information.
 */
export interface EnrichedUser {
  id: string;
  email: string;
  name: string;
  location?: string;
  externalData: {
    weather?: WeatherData;
    timezone?: string;
    localTime?: string;
    additionalInfo?: Record<string, any>;
  };
  metadata: {
    enrichmentSources: string[];
    enrichmentTimestamp: string;
  };
}

/**
 * Weather data from external API.
 */
export interface WeatherData {
  temperature: number;
  conditions: string;
  humidity: number;
  windSpeed: number;
  lastUpdated: string;
}

/**
 * Enriches user data with external information (weather, timezone, etc.).
 * 
 * This pipe demonstrates:
 * - External API calls with error handling
 * - Parallel data fetching for performance
 * - Fallback strategies when external services fail
 * - Metadata tracking for enrichment sources
 * 
 * @example
 * ```typescript
 * const userEnrichmentPipe = createUserEnrichmentPipe();
 * const result = await userEnrichmentPipe.execute({
 *   id: 'user-123',
 *   email: 'user@example.com',
 *   name: 'John Doe',
 *   location: 'New York'
 * });
 * ```
 */
export function createUserEnrichmentPipe(): IPipe<UserForEnrichment, EnrichedUser> {
  return {
    name: 'user-enrichment',
    description: 'Enriches user data with external information like weather and timezone',
    
    async execute(input: UserForEnrichment): Promise<EnrichedUser> {
      const enrichmentSources: string[] = [];
      const externalData: EnrichedUser['externalData'] = {};
      
      try {
        // Fetch weather data if location is provided
        if (input.location) {
          try {
            const weather = await fetchWeatherData(input.location);
            externalData.weather = weather;
            enrichmentSources.push('weather-api');
          } catch (weatherError) {
            // Log but don't fail the entire enrichment if weather fails
            console.warn(`Weather data fetch failed for ${input.location}:`, weatherError);
          }
        }
        
        // Fetch timezone data
        try {
          const timezoneInfo = await fetchTimezoneData(input.location || 'UTC');
          externalData.timezone = timezoneInfo.timezone;
          externalData.localTime = timezoneInfo.localTime;
          enrichmentSources.push('timezone-api');
        } catch (timezoneError) {
          console.warn('Timezone data fetch failed:', timezoneError);
        }
        
        // Add additional enrichment sources as needed
        // This could include:
        // - User profile data from internal services
        // - Geographic information
        // - Social media data (with proper permissions)
        // - Business context data
        
        return {
          ...input,
          externalData,
          metadata: {
            enrichmentSources,
            enrichmentTimestamp: new Date().toISOString()
          }
        };
      } catch (error) {
        const pipelineError: PipelineError = {
          name: 'EnrichmentError',
          message: 'Failed to enrich user data',
          code: 'ENRICHMENT_FAILED',
          timestamp: new Date(),
          recoverable: true, // Enrichment failures are often recoverable
          cause: error instanceof Error ? error : new Error(String(error)),
          context: { input, enrichmentSources }
        };
        throw pipelineError;
      }
    }
  };
}

/**
 * Mock function to fetch weather data from an external API.
 * In a real implementation, this would make an actual HTTP request.
 */
async function fetchWeatherData(location: string): Promise<WeatherData> {
  // Simulate API call delay
  await new Promise(resolve => setTimeout(resolve, 100));
  
  // Mock response - in reality, this would call a weather API
  return {
    temperature: Math.floor(Math.random() * 30) + 10, // 10-40°C
    conditions: ['Sunny', 'Cloudy', 'Rainy', 'Snowy'][Math.floor(Math.random() * 4)],
    humidity: Math.floor(Math.random() * 100),
    windSpeed: Math.floor(Math.random() * 50),
    lastUpdated: new Date().toISOString()
  };
}

/**
 * Mock function to fetch timezone data.
 */
async function fetchTimezoneData(location: string): Promise<{ timezone: string; localTime: string }> {
  // Simulate API call delay
  await new Promise(resolve => setTimeout(resolve, 50));
  
  // Mock response
  const now = new Date();
  return {
    timezone: location === 'New York' ? 'America/New_York' : 'UTC',
    localTime: now.toISOString()
  };
}

/**
 * Enriches data with geolocation information based on IP address or coordinates.
 * 
 * @param locationSource - Source of location data ('ip', 'coordinates', 'address')
 * @returns A pipe that enriches data with geolocation information
 * 
 * @example
 * ```typescript
 * const geoEnrichmentPipe = createGeolocationEnrichmentPipe('ip');
 * ```
 */
export function createGeolocationEnrichmentPipe(
  locationSource: 'ip' | 'coordinates' | 'address'
): IPipe<Record<string, any>, Record<string, any>> {
  return {
    name: `geolocation-enrichment-${locationSource}`,
    description: `Enriches data with geolocation information from ${locationSource}`,
    
    async execute(input: Record<string, any>): Promise<Record<string, any>> {
      try {
        // Extract location based on source
        let location: string | undefined;
        
        switch (locationSource) {
          case 'ip':
            location = input.ipAddress || input.clientIp;
            break;
          case 'coordinates':
            location = input.coordinates 
              ? `${input.coordinates.latitude},${input.coordinates.longitude}`
              : undefined;
            break;
          case 'address':
            location = input.address 
              ? `${input.address.city}, ${input.address.country}`
              : undefined;
            break;
        }
        
        if (!location) {
          // Return input unchanged if no location data
          return {
            ...input,
            _enrichment: {
              geolocation: null,
              note: 'No location data available for enrichment'
            }
          };
        }
        
        // Mock geolocation data fetch
        const geoData = await fetchGeolocationData(location, locationSource);
        
        return {
          ...input,
          geolocation: geoData,
          _enrichment: {
            source: locationSource,
            timestamp: new Date().toISOString()
          }
        };
      } catch (error) {
        // Enrichment failures shouldn't break the pipeline
        console.warn('Geolocation enrichment failed:', error);
        return {
          ...input,
          _enrichment: {
            error: 'Geolocation enrichment failed',
            source: locationSource,
            timestamp: new Date().toISOString()
          }
        };
      }
    }
  };
}

/**
 * Mock function to fetch geolocation data.
 */
async function fetchGeolocationData(location: string, source: string): Promise<Record<string, any>> {
  await new Promise(resolve => setTimeout(resolve, 150));
  
  return {
    country: 'United States',
    city: 'New York',
    timezone: 'America/New_York',
    coordinates: {
      latitude: 40.7128,
      longitude: -74.0060
    },
    source,
    fetchedAt: new Date().toISOString()
  };
}

/**
 * Enriches data with business context from internal systems.
 * 
 * @param contextType - Type of business context to fetch ('customer', 'order', 'product')
 * @returns A pipe that enriches data with business context
 * 
 * @example
 * ```typescript
 * const customerContextPipe = createBusinessContextEnrichmentPipe('customer');
 * ```
 */
export function createBusinessContextEnrichmentPipe(
  contextType: 'customer' | 'order' | 'product'
): IPipe<Record<string, any>, Record<string, any>> {
  return {
    name: `business-context-enrichment-${contextType}`,
    description: `Enriches data with ${contextType} context from internal systems`,
    
    async execute(input: Record<string, any>): Promise<Record<string, any>> {
      try {
        // Extract identifier based on context type
        let identifier: string | undefined;
        
        switch (contextType) {
          case 'customer':
            identifier = input.customerId || input.userId || input.email;
            break;
          case 'order':
            identifier = input.orderId || input.transactionId;
            break;
          case 'product':
            identifier = input.productId || input.sku;
            break;
        }
        
        if (!identifier) {
          return {
            ...input,
            _enrichment: {
              businessContext: null,
              note: `No ${contextType} identifier found`
            }
          };
        }
        
        // Mock business context fetch
        const contextData = await fetchBusinessContext(identifier, contextType);
        
        return {
          ...input,
          businessContext: {
            type: contextType,
            data: contextData,
            fetchedAt: new Date().toISOString()
          }
        };
      } catch (error) {
        console.warn(`Business context enrichment failed for ${contextType}:`, error);
        return {
          ...input,
          _enrichment: {
            error: `Business context enrichment failed for ${contextType}`,
            timestamp: new Date().toISOString()
          }
        };
      }
    }
  };
}

/**
 * Mock function to fetch business context data.
 */
async function fetchBusinessContext(identifier: string, contextType: string): Promise<Record<string, any>> {
  await new Promise(resolve => setTimeout(resolve, 200));
  
  const mockData: Record<string, Record<string, any>> = {
    customer: {
      tier: 'premium',
      joinDate: '2023-01-15',
      lifetimeValue: 1250.75,
      recentActivity: ['purchase', 'support_ticket', 'product_review']
    },
    order: {
      status: 'completed',
      totalAmount: 299.99,
      items: 3,
      shippingMethod: 'express',
      estimatedDelivery: '2024-03-25'
    },
    product: {
      category: 'electronics',
      price: 199.99,
      stock: 45,
      rating: 4.5,
      reviews: 128
    }
  };
  
  return {
    ...mockData[contextType],
    identifier,
    fetchedAt: new Date().toISOString()
  };
}

/**
 * Creates a composite enrichment pipe that runs multiple enrichment pipes in parallel.
 * 
 * @param enrichmentPipes - Array of enrichment pipes to run in parallel
 * @returns A pipe that runs all enrichment pipes and merges their results
 * 
 * @example
 * ```typescript
 * const compositeEnrichmentPipe = createCompositeEnrichmentPipe([
 *   createGeolocationEnrichmentPipe('ip'),
 *   createBusinessContextEnrichmentPipe('customer')
 * ]);
 * ```
 */
export function createCompositeEnrichmentPipe(
  enrichmentPipes: Array<IPipe<Record<string, any>, Record<string, any>>>
): IPipe<Record<string, any>, Record<string, any>> {
  return {
    name: 'composite-enrichment',
    description: `Runs ${enrichmentPipes.length} enrichment pipes in parallel`,
    
    async execute(input: Record<string, any>): Promise<Record<string, any>> {
      // Run all enrichment pipes in parallel
      const enrichmentPromises = enrichmentPipes.map(pipe => 
        pipe.execute(input).catch(error => {
          // Individual enrichment failures shouldn't break the composite
          console.warn(`Enrichment pipe ${pipe.name} failed:`, error);
          return {
            _enrichmentError: {
              pipe: pipe.name,
              error: error.message
            }
          };
        })
      );
      
      const enrichmentResults = await Promise.all(enrichmentPromises);
      
      // Merge all results
      let result = { ...input };
      const enrichmentErrors: Array<{ pipe: string; error: string }> = [];
      
      for (const enrichmentResult of enrichmentResults) {
        if (enrichmentResult._enrichmentError) {
          enrichmentErrors.push(enrichmentResult._enrichmentError);
        } else {
          result = { ...result, ...enrichmentResult };
        }
      }
      
      // Add metadata about the enrichment process
      if (enrichmentErrors.length > 0) {
        result._enrichmentMetadata = {
          totalPipes: enrichmentPipes.length,
          successful: enrichmentPipes.length - enrichmentErrors.length,
          failed: enrichmentErrors.length,
          errors: enrichmentErrors,
          timestamp: new Date().toISOString()
        };
      }
      
      return result;
    }
  };
}