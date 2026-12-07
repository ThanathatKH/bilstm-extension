import re
import torch
import torch.nn as nn
from torch.nn.utils.rnn import pack_padded_sequence
from fastapi import FastAPI
from pydantic import BaseModel

# 1. Load checkpoint and infer layer dimensions automatically
ckpt = torch.load("selected_bilstm.pt", map_location="cpu", weights_only=False)
state_dict = ckpt["state_dict"]
vocab = ckpt["vocab"]

vocab_size, embed_dim = state_dict["embedding.weight"].shape
hidden_dim = state_dict["lstm.weight_hh_l0"].shape[1]
num_classes = state_dict["classifier.weight"].shape[0]


class BiLSTMClassifier(nn.Module):
    def __init__(self, vocab_size, embed_dim, hidden_dim, num_classes):
        super().__init__()
        self.embedding = nn.Embedding(vocab_size, embed_dim, padding_idx=0)
        self.lstm = nn.LSTM(embed_dim, hidden_dim, batch_first=True, bidirectional=True)
        self.classifier = nn.Linear(hidden_dim * 2, num_classes)

    def forward(self, x, lengths):
        emb = self.embedding(x)
        # Pack padded sequences so LSTM ignores <PAD> tokens when computing final hidden states
        packed = pack_padded_sequence(
            emb, lengths.cpu(), batch_first=True, enforce_sorted=False
        )
        _, (h_n, _) = self.lstm(packed)
        feat = torch.cat((h_n[-2], h_n[-1]), dim=1)
        return self.classifier(feat)


model = BiLSTMClassifier(vocab_size, embed_dim, hidden_dim, num_classes)
model.load_state_dict(state_dict)
model.eval()


def encode_text(text: str, max_len: int) -> tuple[list[int], int]:
    tokens = re.findall(r"[a-z0-9]+", text.lower())
    ids = [vocab.get(t, vocab.get("<UNK>", 1)) for t in tokens[:max_len]]
    # pack_padded_sequence requires sequence length >= 1
    seq_len = max(len(ids), 1)

    if len(ids) < max_len:
        ids += [vocab.get("<PAD>", 0)] * (max_len - len(ids))

    return ids, seq_len


app = FastAPI()


class PredictReq(BaseModel):
    text: str
    max_len: int = 256
    threshold: float = 0.5


class BatchPredictReq(BaseModel):
    texts: list[str]
    max_len: int = 256
    threshold: float = 0.5


@app.post("/predict")
def predict(req: PredictReq):
    ids, seq_len = encode_text(req.text, req.max_len)
    x = torch.tensor([ids], dtype=torch.long)
    lengths = torch.tensor([seq_len], dtype=torch.long)

    with torch.no_grad():
        logits = model(x, lengths)
        if num_classes == 1:
            prob = torch.sigmoid(logits).item()
        else:
            prob = torch.softmax(logits, dim=-1)[0, 1].item()

    label = "Spam" if prob >= req.threshold else "Ham"
    return {"label": label, "score": prob}


@app.post("/predict_batch")
def predict_batch(req: BatchPredictReq):
    if not req.texts:
        return {"results": []}

    encoded = [encode_text(t, req.max_len) for t in req.texts]
    batch_ids = [item[0] for item in encoded]
    batch_lens = [item[1] for item in encoded]

    x = torch.tensor(batch_ids, dtype=torch.long)
    lengths = torch.tensor(batch_lens, dtype=torch.long)

    with torch.no_grad():
        logits = model(x, lengths)
        if num_classes == 1:
            probs = torch.sigmoid(logits).squeeze(-1).tolist()
        else:
            probs = torch.softmax(logits, dim=-1)[:, 1].tolist()

    results = [
        {"label": "Spam" if p >= req.threshold else "Ham", "score": p}
        for p in probs
    ]
    return {"results": results}