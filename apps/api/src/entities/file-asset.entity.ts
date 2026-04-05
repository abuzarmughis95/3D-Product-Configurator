import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('file_assets')
export class FileAsset {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  bucket: string;

  @Column()
  key: string;

  @Column()
  originalName: string;

  @Column({ type: 'varchar', nullable: true })
  mimeType: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
