import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ObjectEntity, ObjectDocument } from './object.schema';
import { S3Service } from '../s3/s3.service';
import { ObjectsGateway } from './objects.gateway';

@Injectable()
export class ObjectsService {
  constructor(
    @InjectModel(ObjectEntity.name)
    private objectModel: Model<ObjectDocument>,
    private s3Service: S3Service,
    private gateway: ObjectsGateway,
  ) {}

  async create(
    title: string,
    description: string,
    file: Express.Multer.File,
  ): Promise<ObjectDocument> {
    const imageUrl = await this.s3Service.uploadFile(file);
    const created = await this.objectModel.create({ title, description, imageUrl });
    this.gateway.notifyNewObject(created);
    return created;
  }

  async findAll(): Promise<ObjectDocument[]> {
    return this.objectModel.find().sort({ createdAt: -1 }).exec();
  }

  async findOne(id: string): Promise<ObjectDocument> {
    const found = await this.objectModel.findById(id).exec();
    if (!found) throw new NotFoundException('Object not found');
    return found;
  }

  async remove(id: string): Promise<void> {
    const found = await this.findOne(id);
    await this.s3Service.deleteFile(found.imageUrl);
    await this.objectModel.findByIdAndDelete(id).exec();
    this.gateway.notifyDeletedObject(id);
  }
}