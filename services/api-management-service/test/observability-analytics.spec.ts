import { AnalyticsService } from '../src/services/analytics.service';
import { LogsService } from '../src/services/logs.service';
import { ObservabilityService } from '../src/services/observability.service';
import { RouteRepository } from '../src/repositories/route.repository';
import { DatabaseService } from '../src/database/database.service';

describe('Observability, Analytics & Logs Service Tests', () => {
  let analyticsService: AnalyticsService;
  let logsService: LogsService;
  let observabilityService: ObservabilityService;
  let mockRouteRepo: jest.Mocked<Partial<RouteRepository>>;
  let mockDb: jest.Mocked<Partial<DatabaseService>>;

  beforeEach(() => {
    mockRouteRepo = {
      findAll: jest.fn().mockResolvedValue({
        items: [
          { path: '/api/v1/products', method: 'GET', requestsCount24h: 12000, avgLatencyMs: 18, errorRatePercent: 0.1 },
        ],
        total: 1,
      } as any),
    };

    mockDb = {
      healthCheck: jest.fn().mockResolvedValue(true),
    };

    analyticsService = new AnalyticsService(mockRouteRepo as RouteRepository);
    logsService = new LogsService();
    observabilityService = new ObservabilityService(mockDb as DatabaseService);
  });

  it('1. should return normalized analytics summary data', async () => {
    const summary = await analyticsService.getAnalyticsSummary();
    expect(summary.totalRequests).toBeGreaterThan(0);
    expect(summary.trafficSeries.length).toBeGreaterThan(0);
    expect(summary.statusDistribution.length).toBe(4);
    expect(summary.kpis.totalRequests).toBeDefined();
  });

  it('2. should return filtered logs with valid structure', async () => {
    const logsRes = await logsService.getLogs({ limit: 5 });
    expect(logsRes.logs.length).toBeGreaterThan(0);
    expect(logsRes.logs[0].requestId).toBeDefined();
  });

  it('3. should aggregate cluster telemetry across services', async () => {
    const telemetry = await observabilityService.getTelemetry();
    expect(telemetry.systemStatus).toBe('HEALTHY');
    expect(telemetry.services.length).toBe(5);
    expect(telemetry.infrastructure.postgres.status).toBe('HEALTHY');
  });
});
