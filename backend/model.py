import torch
import torch.nn as nn
from torchvision import models, transforms
from PIL import Image
import io

# Food-101 sınıf isimleri (alfabetik sırada)
FOOD_CLASSES = [
    'apple_pie', 'baby_back_ribs', 'baklava', 'beef_carpaccio', 'beef_tartare',
    'beet_salad', 'beignets', 'bibimbap', 'bread_pudding', 'breakfast_burrito',
    'bruschetta', 'caesar_salad', 'cannoli', 'caprese_salad', 'carrot_cake',
    'ceviche', 'cheese_plate', 'cheesecake', 'chicken_curry', 'chicken_quesadilla',
    'chicken_wings', 'chocolate_cake', 'chocolate_mousse', 'churros', 'clam_chowder',
    'club_sandwich', 'crab_cakes', 'creme_brulee', 'croque_madame', 'cup_cakes',
    'deviled_eggs', 'donuts', 'dumplings', 'edamame', 'eggs_benedict',
    'escargots', 'falafel', 'filet_mignon', 'fish_and_chips', 'foie_gras',
    'french_fries', 'french_onion_soup', 'french_toast', 'fried_calamari', 'fried_rice',
    'frozen_yogurt', 'garlic_bread', 'gnocchi', 'greek_salad', 'grilled_cheese_sandwich',
    'grilled_salmon', 'guacamole', 'gyoza', 'hamburger', 'hot_and_sour_soup',
    'hot_dog', 'huevos_rancheros', 'hummus', 'ice_cream', 'lasagna',
    'lobster_bisque', 'lobster_roll_sandwich', 'macaroni_and_cheese', 'macarons', 'miso_soup',
    'mussels', 'nachos', 'omelette', 'onion_rings', 'oysters',
    'pad_thai', 'paella', 'pancakes', 'panna_cotta', 'peking_duck',
    'pho', 'pizza', 'pork_chop', 'poutine', 'prime_rib',
    'pulled_pork_sandwich', 'ramen', 'ravioli', 'red_velvet_cake', 'risotto',
    'samosa', 'sashimi', 'scallops', 'seaweed_salad', 'shrimp_and_grits',
    'spaghetti_bolognese', 'spaghetti_carbonara', 'spring_rolls', 'steak', 'strawberry_shortcake',
    'sushi', 'tacos', 'takoyaki', 'tiramisu', 'tuna_tartare',
    'waffles'
]

class FoodRecognitionModel:
    def __init__(self, model_path='../models/food_recognition_model.pth'):
        """
        Food-101 modelini yükler
        """
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        
        # Model mimarisini oluştur (ResNet50)
        self.model = models.resnet50(weights=None)
        
        # Sadece son katmanı eğitilebilir yap
        for param in self.model.parameters():
            param.requires_grad = False
        
        # Son katmanı 101 sınıf için değiştir
        num_ftrs = self.model.fc.in_features
        self.model.fc = nn.Linear(num_ftrs, 101)
        
        # Modeli device'a taşı
        self.model = self.model.to(self.device)
        
        # Ağırlıkları yükle
        self.model.load_state_dict(
            torch.load(model_path, map_location=self.device)
        )
        
        # Değerlendirme moduna al
        self.model.eval()
        
        # Görüntü dönüşümleri (ImageNet normalizasyonu)
        self.transform = transforms.Compose([
            transforms.Resize(256),
            transforms.CenterCrop(224),
            transforms.ToTensor(),
            transforms.Normalize(
                mean=[0.485, 0.456, 0.406],
                std=[0.229, 0.224, 0.225]
            )
        ])
        
        print(f"Model başarıyla yüklendi! Device: {self.device}")
    
    def predict(self, image_bytes):
        """
        Görüntüden yemek tahmini yapar
        
        Args:
            image_bytes: Görüntü byte array
            
        Returns:
            dict: {
                'prediction': str (yemek adı),
                'confidence': float (güven skoru),
                'top_3': list (ilk 3 tahmin)
            }
        """
        try:
            # Byte array'den PIL Image'e dönüştür
            image = Image.open(io.BytesIO(image_bytes)).convert('RGB')
            
            # Transform uygula
            image_tensor = self.transform(image).unsqueeze(0).to(self.device)
            
            # Tahmin yap
            with torch.no_grad():
                outputs = self.model(image_tensor)
                probabilities = torch.nn.functional.softmax(outputs[0], dim=0)
                
                # En yüksek 3 tahmini al
                top3_prob, top3_indices = torch.topk(probabilities, 3)
                
                top3_predictions = []
                for i in range(3):
                    class_name = FOOD_CLASSES[top3_indices[i].item()]
                    confidence = top3_prob[i].item() * 100
                    top3_predictions.append({
                        'name': class_name.replace('_', ' ').title(),
                        'confidence': round(confidence, 2)
                    })
                
                return {
                    'success': True,
                    'prediction': top3_predictions[0]['name'],
                    'confidence': top3_predictions[0]['confidence'],
                    'top_3': top3_predictions
                }
                
        except Exception as e:
            return {
                'success': False,
                'error': str(e)
            }

# Global model instance
food_model = None

def get_model():
    """Model instance'ını döndürür (lazy loading)"""
    global food_model
    if food_model is None:
        food_model = FoodRecognitionModel()
    return food_model
