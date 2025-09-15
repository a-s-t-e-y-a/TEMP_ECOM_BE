import { IWithTransactionClient } from 'src/prisma/prisma.service';
import { CreatePrescriptionDto } from './dto/create-prescription.dto';

interface ICreatePrescription extends IWithTransactionClient {
  createPrescriptionDto: CreatePrescriptionDto;
  user_id: string;
}
