import { Document, model, Schema, models, deleteModel } from "mongoose";
import { v4 as uuidv4 } from "uuid";

export interface ICarImage extends Document {
  carID: string;
  path: string;
  uuid: string;
  public_id: string;
  order?: number;
}

const carImageSchema: Schema = new Schema<ICarImage>(
  {
    carID: {
      type: String,
      required: true,
    },
    path: {
      type: String,
      required: true,
    },
    uuid: {
      type: String,
      required: true,
    },
    public_id: {
      type: String,
      required: true,
    },
    // Posicion de la foto en la galeria, la mas chica va primero. Las fotos viejas no lo tienen
    // y quedan en 0, asi que se ordenan entre ellas por fecha como antes. Lo escribe el editor
    // de vehiculos cuando reordenan (PUT /api/gallery/order) y al subir una nueva.
    order: {
      type: Number,
      required: false,
      default: 0,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// En desarrollo el servidor guarda el modelo entre recargas. Si quedo uno viejo, de antes de
// agregar order, mongoose descarta ese campo sin avisar y el orden de la galeria no se guarda.
// Por eso, si el modelo cacheado no conoce order, se borra y se vuelve a crear con el esquema actual.
// En produccion el proceso arranca limpio y esto no hace nada.
if (models.car_images && !models.car_images.schema.path("order")) {
  deleteModel("car_images");
}
const CarImageModel = models.car_images || model("car_images", carImageSchema);

export default CarImageModel;
