import {model , Schema} from "mongoose";

/**
 * @courseSchema - Mongoose schema for Course.
 * This schema defines the structure and validation rules for course data, including title, description, category, thumbnail, lectures, and metadata.
 */

const courseSchema = new Schema({
    title:{
        type:String,
        required:[true, "Vui lòng nhập tiêu đề" ],
        minLength:[8, "Tiêu đề cần ít nhất 8 ký tự"],
        maxLength:[60,"Tiêu đề không được quá 60 ký tự"],
        trim:true
    },
    description:{
        type: String,
        required:[true, "Vui lòng nhập mô tả" ],
        minLength:[8, "Mô tả cần ít nhất 8 ký tự"],
        maxLength:[200,"Mô tả không được quá 200 ký tự"],
        trim:true
    },
    category:{
        type:String,
        required:[true, "Vui lòng nhập danh mục" ],
    },
    thumbnail:{
        public_id:{
            type:String,
            required:true,
        },
        secure_url:{
            type:String,
            required:true,
        }
    },
    lectures:[
        {
            title:String,
            description:String,
            lecture:{
                public_id:{
                    type:String,
                    required:true,
                },
                secure_url:{
                    type:String,
                    required:true,
                }
            }
        }
    ],
    numberOfLectures:{
        type:Number,
        default:0,
    },
    createdBy:{
        type:String,
        required:[true, "Vui lòng nhập tên giảng viên"],
    }

},{
    timestamps:true
})

const Course = model('Course', courseSchema);

export default Course;