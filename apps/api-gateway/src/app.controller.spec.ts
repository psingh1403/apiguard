import { HealthController } from './controllers/health.controller';

describe('API Gateway HealthController', () => {
  let healthController: HealthController;

  beforeEach(() => {
    healthController = new HealthController();
  });

  it('should return healthy status', () => {
    const res = healthController.health();
    expect(res.service).toBe('api-gateway');
    expect(res.status).toBe('healthy');
  });
});
