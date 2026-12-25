import { Injectable } from '@nestjs/common';
import { promises } from 'dns';

@Injectable()
export class BatchService {
  
  public async batchRollback(): Promise<void> {
    console.log("batchRollback")
    
  }
  
  public async batchProperties(): Promise<void> {
    console.log("batchProperties")
    
  }
  
  public async batchAgents(): Promise<void> {
    console.log("batchAgents")
    
  }
  
  public getHello(): string {
    return 'this is nestar batch api!';
  }
}
