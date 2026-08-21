import { HealthController } from './controllers/health.controller';
import { DatabaseService } from './database/database.service';

describe('Order Service HealthController', () => {
  let healthController: HealthController;
  let mockDbService: Partial<DatabaseService>;

  beforeEach(() => {
    mockDbService = {
      healthCheck: jest.fn().mockResolvedValue(true),
    };
    healthController = new HealthController(mockDbService as DatabaseService);
  });

  it('should return healthy status', () => {
    const res = healthController.health();
    expect(res.service).toBe('order-service');
    expect(res.status).toBe('healthy');
  });
});
