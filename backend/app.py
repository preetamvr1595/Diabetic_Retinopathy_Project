from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import os
import cv2
import numpy as np
import base64
import uuid
import json
from werkzeug.security import generate_password_hash, check_password_hash
from filters import apply_all_filters
from segmentation import segment_image
from classification import classify_image

app = Flask(__name__)
CORS(app) # Enable CORS for React frontend
app.config['MAX_CONTENT_LENGTH'] = 32 * 1024 * 1024 # 32MB limit for high-res images

UPLOAD_FOLDER = os.path.join(os.getcwd(), "uploads")
USERS_FILE = os.path.join(os.getcwd(), "users.json")
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# Initialize users file if it doesn't exist
if not os.path.exists(USERS_FILE):
    with open(USERS_FILE, 'w') as f:
        json.dump({}, f)

def load_users():
    with open(USERS_FILE, 'r') as f:
        return json.load(f)

def save_users(users):
    with open(USERS_FILE, 'w') as f:
        json.dump(users, f)

# Auth Endpoints
@app.route('/api/auth/signup', methods=['POST'])
def signup():
    data = request.json
    email = data.get('email')
    password = data.get('password')
    name = data.get('name')
    
    if not email or not password:
        return jsonify({"error": "Email and password required"}), 400
        
    users = load_users()
    if email in users:
        return jsonify({"error": "User already exists"}), 400
        
    users[email] = {
        "password": generate_password_hash(password),
        "name": name or "Clinical User"
    }
    save_users(users)
    return jsonify({"message": "User created successfully", "user": {"email": email, "name": users[email]['name']}}), 201

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.json
    email = data.get('email')
    password = data.get('password')
    
    if not email or not password:
        return jsonify({"error": "Email and password required"}), 400
        
    users = load_users()
    user = users.get(email)
    
    if user and check_password_hash(user['password'], password):
        return jsonify({
            "message": "Login successful",
            "user": {
                "email": email,
                "name": user['name']
            }
        }), 200
        
    return jsonify({"error": "Invalid email or password"}), 401

# Helper to encode image to base64
def encode_image(img_path):
    if not os.path.exists(img_path):
        return None
    with open(img_path, "rb") as f:
        return base64.b64encode(f.read()).decode('utf-8')

def encode_cv2_image(img_array):
    _, buffer = cv2.imencode('.jpg', img_array)
    return base64.b64encode(buffer).decode('utf-8')

@app.route('/api/upload', methods=['POST'])
def upload_image():
    if 'image' not in request.files:
        return jsonify({"error": "No image part"}), 400
    file = request.files['image']
    if file.filename == '':
        return jsonify({"error": "No selected file"}), 400
    
    # Save file with unique ID
    ext = os.path.splitext(file.filename)[1]
    filename = f"{uuid.uuid4()}{ext}"
    filepath = os.path.join(UPLOAD_FOLDER, filename)
    file.save(filepath)
    
    return jsonify({
        "message": "Image uploaded successfully",
        "id": filename,
        "url": f"/uploads/{filename}",
        "base64": encode_image(filepath) # Send back preview
    })

@app.route('/api/filters/<image_id>', methods=['GET'])
def get_filters(image_id):
    filepath = os.path.join(UPLOAD_FOLDER, image_id)
    if not os.path.exists(filepath):
        return jsonify({"error": "Image not found"}), 404
        
    # Apply filters
    try:
        results = apply_all_filters(filepath)
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    
    # Format response
    response_data = []
    for name, data in results.items():
        response_data.append({
            "name": name,
            "metrics": data['metrics'],
            "image": encode_cv2_image(data['image'])
        })
        
    return jsonify(response_data)

@app.route('/api/segment/<image_id>', methods=['GET'])
def get_segmentation(image_id):
    filepath = os.path.join(UPLOAD_FOLDER, image_id)
    if not os.path.exists(filepath):
        return jsonify({"error": "Image not found"}), 404
        
    try:
        mask_path = segment_image(filepath)
        if mask_path is None:
            return jsonify({"error": "Segmentation failed"}), 500
            
        return jsonify({
            "original": encode_image(filepath),
            "mask": encode_image(mask_path)
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/classify/<image_id>', methods=['GET'])
def get_classification(image_id):
    print(f"DEBUG: Classification request for {image_id}")
    filepath = os.path.join(UPLOAD_FOLDER, image_id)
    if not os.path.exists(filepath):
        print(f"DEBUG: File not found: {filepath}")
        return jsonify({"error": "Image not found"}), 404
        
    try:
        print(f"DEBUG: Running classify_image for {image_id}")
        label, confidence = classify_image(filepath)
        print(f"DEBUG: Result: {label}, {confidence}")
        return jsonify({
            "label": label,
            "confidence": float(confidence)
        })
    except Exception as e:
        import traceback
        traceback.print_exc()
        print(f"DEBUG: Classification Error: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/diagnose/<image_id>', methods=['GET'])
def get_diagnosis(image_id):
    print(f"DEBUG: Diagnosis request for {image_id}")
    filepath = os.path.join(UPLOAD_FOLDER, image_id)
    if not os.path.exists(filepath):
        print(f"DEBUG: File not found: {filepath}")
        return jsonify({"error": "Image not found"}), 404
        
    try:
        print(f"DEBUG: Running classify_image for {image_id}")
        label, confidence = classify_image(filepath)
        # Map label to a professional verdict string
        verdict = label.replace('_', ' ')
        if label == "No_DR":
            verdict = "No DR Detected"
        
        print(f"DEBUG: Result: {verdict}, {confidence}")
        return jsonify({
            "verdict": verdict,
            "confidence": float(confidence)
        })
    except Exception as e:
        import traceback
        traceback.print_exc()
        print(f"DEBUG: Diagnosis Error: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({"status": "healthy", "service": "RetinaCore-API"}), 200

@app.route('/uploads/<path:filename>')
def serve_uploads(filename):
    return send_from_directory(UPLOAD_FOLDER, filename)

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    print(f"Starting Flask Server on port {port}...")
    app.run(host='0.0.0.0', debug=False, port=port)
