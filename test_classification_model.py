import os
import sys

# Add the backend directory to the path
sys.path.append(os.path.join(os.getcwd(), 'backend'))

from classification import classify_image, get_model

model = get_model()
if model is None:
    print("FAILED TO LOAD MODEL")
else:
    print("MODEL LOADED SUCCESSFULLY")
    print(f"Model input shape: {model.input_shape}")
    print(f"Model output shape: {model.output_shape}")
