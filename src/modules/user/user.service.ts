import { Injectable,NotFoundException } from '@nestjs/common';
import { InjectModel} from '@nestjs/mongoose';
import { Model,isValidObjectId } from 'mongoose';
import { User } from './user.schema';
import { UserDto } from './dto/user.dto'
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UserService {
     constructor(@InjectModel(User.name) private userModel: Model<User>) {}

     
 async create(createUserDto: UserDto): Promise<User> {
  const newUser = new this.userModel(createUserDto); 
  return newUser.save();
}
    
  async findUser(identifier: string) {
    if (isValidObjectId(identifier)) {
      console.log("in find user ")
      const userById = await this.userModel.findOne({ _id: identifier });
      if (!userById) throw new NotFoundException('User not found');
      return userById;
    }

    const userByEmail = await this.userModel.findOne({ email: identifier });
    if (!userByEmail) throw new NotFoundException('User not found');
    return userByEmail;
  }

//  async getProfile(userId:string){
//   if(isValidObjectId(userId )){
//       const userById = await this.userModel.findOne({ _id: userId });
//        if (!userById) throw new NotFoundException('User not found');
//       return userById;
//   }
//  }

  async updateProfile(userId: string, updateData: UpdateProfileDto): Promise<User> {
    // Validate that the user exists
    const existingUser = await this.userModel.findById(userId);
    if (!existingUser) {
      throw new NotFoundException('User not found');
    }
    // Update and return the user
    const updatedUser = await this.userModel.findByIdAndUpdate(
      userId,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!updatedUser) {
      throw new NotFoundException('User not found after update');
    }

    return updatedUser;
  }

}
