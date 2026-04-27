import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../api/axios';

const QUEUE_KEY = '@report_sync_queue';

export interface LogFile {
  uri: string;
  name: string;
  type: string;
}

export interface UnsentLog {
  id: string;
  attendance_id: number;
  description: string;
  images?: LogFile[];
  documents?: LogFile[];
  timestamp: string;
}

class SyncService {
  async getQueue(): Promise<UnsentLog[]> {
    try {
      const data = await AsyncStorage.getItem(QUEUE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('Failed to load sync queue', e);
      return [];
    }
  }

  async addToQueue(log: Omit<UnsentLog, 'id' | 'timestamp'>) {
    const queue = await this.getQueue();
    const newLog: UnsentLog = {
      ...log,
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
    };
    queue.push(newLog);
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
    console.log('Log added to sync queue offline');
  }

  async removeFromQueue(id: string) {
    const queue = await this.getQueue();
    const updated = queue.filter(item => item.id !== id);
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(updated));
  }

  async processQueue(onProgress?: (msg: string) => void) {
    const queue = await this.getQueue();
    if (queue.length === 0) return;

    console.log(`Starting sync for ${queue.length} items...`);
    onProgress?.(`${queue.length} ta topshiriq sinxronizatsiya qilinmoqda...`);

    for (const item of queue) {
      try {
        const formData = new FormData();
        formData.append('attendance_id', item.attendance_id.toString());
        formData.append('description', item.description);
        
        if (item.images && item.images.length > 0) {
          item.images.forEach(img => {
            formData.append('images[]', {
              uri: img.uri,
              name: img.name,
              type: img.type,
            } as any);
          });
        }

        if (item.documents && item.documents.length > 0) {
          item.documents.forEach(doc => {
            formData.append('documents[]', {
              uri: doc.uri,
              name: doc.name,
              type: doc.type,
            } as any);
          });
        }

        const response = await api.post('/attendance/logs', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });

        if (response.data.status) {
          await this.removeFromQueue(item.id);
          console.log(`Synced item ${item.id} successfully`);
        }
      } catch (e) {
        console.error(`Failed to sync item ${item.id}`, e);
      }
    }
    
    onProgress?.('Sinxronizatsiya yakunlandi');
  }
}

export default new SyncService();
