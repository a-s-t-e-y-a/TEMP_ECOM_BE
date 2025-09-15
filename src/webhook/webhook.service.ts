import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class WebhookService {
  private readonly logger = new Logger(WebhookService.name);

  constructor(private readonly configService: ConfigService) {}

  /**
   * Generic webhook trigger for content changes
   */
  async triggerWebhook(contentType: string, action: string, data: any): Promise<void> {
    this.logger.log(`Triggering webhook for ${contentType} ${action}`);
    
    // Trigger sitemap regeneration for content changes
    this.triggerSitemapRegenerationAsync();
  }

  /**
   * Trigger sitemap regeneration webhook
   */
  async triggerSitemapRegeneration(): Promise<boolean> {
    try {
      const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3000';
      const apiKey = this.configService.get<string>('SITEMAP_REGENERATION_API_KEY');
      
      const webhookUrl = `${frontendUrl}/api/regenerate-sitemap`;
      
      this.logger.log(`Triggering sitemap regeneration webhook: ${webhookUrl}`);
      
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(apiKey && { 'Authorization': `Bearer ${apiKey}` })
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        this.logger.error(`Webhook failed with status ${response.status}: ${errorText}`);
        return false;
      }

      const data = await response.json();
      this.logger.log(`Sitemap regeneration successful: ${JSON.stringify(data)}`);
      return true;

    } catch (error) {
      this.logger.error('Error triggering sitemap regeneration webhook:', error);
      return false;
    }
  }

  /**
   * Trigger sitemap regeneration with retry logic
   */
  async triggerSitemapRegenerationWithRetry(
    maxRetries: number = 3,
    delayMs: number = 1000
  ): Promise<boolean> {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      this.logger.log(`Attempting sitemap regeneration (attempt ${attempt}/${maxRetries})...`);
      
      const success = await this.triggerSitemapRegeneration();
      
      if (success) {
        this.logger.log('Sitemap regeneration successful!');
        return true;
      }
      
      if (attempt < maxRetries) {
        this.logger.log(`Retrying in ${delayMs}ms...`);
        await new Promise(resolve => setTimeout(resolve, delayMs));
        delayMs *= 2; // Exponential backoff
      }
    }
    
    this.logger.error('Sitemap regeneration failed after all retries');
    return false;
  }

  /**
   * Trigger sitemap regeneration asynchronously (fire and forget)
   */
  triggerSitemapRegenerationAsync(): void {
    this.triggerSitemapRegenerationWithRetry().catch(error => {
      this.logger.error('Async sitemap regeneration failed:', error);
    });
  }
} 